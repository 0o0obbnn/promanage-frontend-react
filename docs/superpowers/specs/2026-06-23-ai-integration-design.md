# AI 深度集成设计规范 (AI Integration Design Spec)

* **设计日期**: 2026-06-23
* **设计范围**: 在 ProManage 项目中深度集成 AI 能力。首期交付"AI 接入底座 + 变更影响分析(LLM)试点场景"，并为后续 RAG 语义搜索、内容生成自动化两条线预留扩展位。
* **技术决策**: Java 主业务后端 + 新增 Python AI 微服务（FastAPI + LangChain）的混合架构；LLM 模型可插拔；专用向量库（Milvus / Qdrant）；前端复用现有 React 版 AI 面板 UI，由 mock 切换为真实 SSE 调用。

> **待定决策（不阻塞首期）**：向量库具体选 Milvus 还是 Qdrant，留待二期 RAG 实施前根据实际检索需求与部署环境最终确定。首期仅需建立连接与健康检查，二者 API 差异不大，届时切换成本可控。

---

## 0. 背景与现状 (Background)

* **后端** (`promanage-backend`, Spring Boot 3.5 / Java 21 / MyBatis-Plus / PostgreSQL): 成熟稳定，但**完全没有 AI/LLM 集成**（无 spring-ai、无任何 LLM SDK）。`ChangeRequestImpactAnalyzer` 为纯规则/启发式实现（含 `confidenceScore`、`analysisVersion` 字段，但基于程序化分析而非模型）。
* **前端** (`promanage-frontend-react`, React 19): 已有一套**"Agent / Hermes Copilot"子系统**（需求拆分草稿、周报生成、bug 自愈演示、人在环审批等），但 **100% 本地 mock 模拟**——靠 `setTimeout` 与写死字符串，无真实 LLM 调用。受环境变量 `VITE_AGENT_MOCK=true` 控制。
* **历史决策** (`HANDOFF.md` D2): 此前约定"只做 Track A（启发式 + 人工确认），不移植 712 行模拟 Agent；Track B（LLM）仅 feature-flag"。本设计即正式启动 Track B，并将 mock Agent 改造为真实 LLM 驱动。

### 三子系统路线（分阶段）
1. **变更影响分析（LLM）** — 首期试点，本文档主要交付内容。
2. **RAG 语义搜索** — 二期。文档/任务/变更全量 embedding 入向量库，改造 `SearchController` 支持语义检索 + 关键词混合，Copilot 对话接入项目知识。
3. **内容生成自动化** — 三期。需求→测试用例、周报/日报、文档润色、提交信息摘要等多点散落场景。

---

## 1. 整体架构 (Architecture)

```
┌─────────────────────────────────────────────────────────────────┐
│  promanage-frontend-react  (React 19)                            │
│  现有 AI overlay / AIInsightPanel → 改为调用真实后端 SSE 接口       │
└───────────────────────────┬─────────────────────────────────────┘
                            │ SSE / REST（携带 JWT）
┌───────────────────────────▼─────────────────────────────────────┐
│  promanage-backend  (Spring Boot 3.5 / Java 21)                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ 新增 AI 网关层                                             │   │
│  │  - AiProxyController       通用 AI 透传网关（SSE）          │   │
│  │  - ChangeRequestController 新增 aiImpactAnalysis(id) 端点  │   │
│  │  - AiServiceClient         调 Python 的 WebClient（SSE）   │   │
│  │  - AiUsageRecord           审计 / 成本追踪实体              │   │
│  └────────────────────────┬─────────────────────────────────┘   │
│  现有业务层不变（CRUD / JWT / 多租户 / Flyway / OpenAPI）          │
└───────────────────────────┬─────────────────────────────────────┘
                            │ 内部 HTTP（SSE 透传）+ 服务间鉴权
┌───────────────────────────▼─────────────────────────────────────┐
│  promanage-ai-service  (Python / FastAPI + LangChain)  ← 新建   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ LangChain 抽象层（模型可插拔：GLM / 通义 / DeepSeek / OAI）│   │
│  │ /ai/impact-analysis  变更影响分析（首期试点）              │   │
│  │ /ai/chat             Copilot 对话（底座占位，二期接入）    │   │
│  │ /ai/rag/query        RAG 检索（底座占位，二期接入）        │   │
│  └────────────────────────┬─────────────────────────────────┘   │
│  Prompt 管理 / 流式输出 / embedding 生成                          │
└───────────────────────────┬─────────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────────┐
│  Milvus 或 Qdrant  (专用向量库)  ← 新建                          │
│  首期仅建立连接与健康检查，为二期 RAG 预留                          │
└─────────────────────────────────────────────────────────────────┘
```

### 1.1 职责划分
* **Java 后端**：业务 CRUD、JWT 鉴权、多租户隔离、限流、审计、OpenAPI 文档；负责组装上下文、把用户请求转发给 Python 服务、透传 SSE 流给前端。
* **Python AI 服务**：所有"思考"逻辑——LLM 调用、Prompt 工程、RAG 编排、agentic workflow、文档解析、embedding 生成。**LLM API key 仅在 Python 侧配置，不进入 Java 侧或前端。**
* **前端**：现有 mock Agent UI 改为调用真实 SSE 接口；保留 mock 作为降级/演示通道。

### 1.2 为什么是 Java + Python（而非纯 spring-ai）
* Java 生态的 AI 工具链（LangChain4j 为社区项目）在 RAG 高级特性（reranking、query transformation、graph RAG、agentic workflow、function calling 工具生态、复杂文档解析）上明显落后于 Python 的 LangChain/LlamaIndex。
* 本项目明确要做"深度集成"且选了专用向量库，正是 Python 生态最强的领域；Java 专注其擅长的业务/权限/事务。
* 代价：多一个有状态 Python 服务（多一套部署/监控/CI），Java↔Python 之间需约定接口契约，SSE 流式透传需处理。

---

## 2. 试点场景数据流 (Impact Analysis Data Flow)

```
用户在变更详情页点"AI 重新分析影响"
  ↓
React: AIInsightPanel → POST /api/v1/change-requests/{id}/ai-impact (SSE)
  ↓ （携带 JWT，经 JwtAuthenticationFilter + @PreAuthorize）
Java: ChangeRequestController.aiImpactAnalysis(id)
  ↓ 1. 从 DB 取变更 + 关联任务/文档（复用现有 service）
  ↓ 2. 组装 context（JSON）
  ↓ 3. 内部调用 Python: POST http://ai-service/ai/impact-analysis (SSE)
  ↓    （携带服务间 token，在 ai-service 配置中共享密钥）
Python: /ai/impact-analysis
  ↓ 1. 用 LangChain 构造 Prompt（变更描述 + 关联项 + 历史约束）
  ↓ 2. 可选：先 RAG 检索相似历史变更（首期跳过，二期加入）
  ↓ 3. 调 LLM（可插拔模型），流式输出
  ↓ 4. 结构化解析结果（受影响项 + 理由 + 置信度）
  ↓ SSE 流式返回
Java: 透传 SSE → 前端
  ↓ 同时：异步保存分析结果到 tb_change_impact（复用现有表）
React: AIInsightPanel 流式渲染，完成后更新影响面板
```

### 2.1 复用既有资产
* `ChangeRequestController`、`ChangeRequestImpactAnalyzer`（启发式结果作为降级 baseline）、`tb_change_impact` 表、`AIInsightPanel.tsx` / `AIInsightPanel.vue`、RBAC 权限校验、多租户隔离。

---

## 3. 各层关键组件 (Components)

### 3.1 Python AI 服务（`promanage-ai-service/`，新建）
* `app/main.py` — FastAPI 入口，注册路由、CORS、服务间鉴权中间件。
* `app/config.py` — 模型 provider / API key / base-url、向量库地址、服务 token 配置（读 `.env`）。
* `app/llm/factory.py` — 按 config 产出可插拔模型实例（统一走 OpenAI 兼容接口，支持 GLM / 通义 / DeepSeek / OpenAI 等）。
* `app/llm/streaming.py` — 流式生成封装（LangChain `astream` → SSE）。
* `app/routers/impact_analysis.py` — `POST /ai/impact-analysis`，接收 context JSON，构造 Prompt，流式返回结构化结果。
* `app/routers/chat.py`、`app/routers/rag.py` — 底座占位（首期空实现 + 501，二期填充）。
* `app/prompts/impact_analysis.py` — 版本化 Prompt 模板，便于迭代与 A/B。
* `app/vectorstore/` — Milvus / Qdrant 连接 + 健康检查（首期只建连接，不灌数据）。
* `app/middleware/service_auth.py` — 校验 `X-AI-Service-Token`。
* `.env.example` — 配置项示例。

### 3.2 Java 后端（最小侵入）
* `promanage-service/.../ai/AiServiceClient.java` — WebClient 调 Python，支持 SSE 流式透传。
* `promanage-api/.../controller/AiProxyController.java` — 通用 AI 透传网关。
* `ChangeRequestController.aiImpactAnalysis(id)` — 取变更+关联项 → 组装 context → 调 Python → 透传 SSE → 异步落库。
* `promanage-service/.../entity/AiUsageRecord.java` + Flyway 迁移 — 审计/成本追踪（user / tenant / model / prompt_tokens / completion_tokens / 耗时 / feature）。
* 复用 `JwtAuthenticationFilter`、`@PreAuthorize`、`TenantInterceptor`、`RateLimitFilter`（AI 接口单独限流）。
* `application.yml`：`ai.service-url`、`ai.service-token`、`ai.enabled`（全局 feature flag）、`ai.feature.impact-analysis`。

### 3.3 前端（React 版，首期）
* `src/api/modules/ai.ts` — AI 相关接口封装（SSE fetch）。
* `src/stores/useAgentStore.ts` — `analyzeImpact` 由 mock 改真实 SSE 调用，保留 mock 作 fallback。
* `src/pages/project/components/AIInsightPanel.tsx` — 流式渲染 LLM 输出，完成后更新影响面板。
* `VITE_AGENT_MOCK` 开关：`false` 走真实后端，`true` 保留 demo（过渡期保险）。

---

## 4. 横切关注点 (Cross-Cutting Concerns)

* **安全 / 鉴权**：前端→Java 走现有 JWT；Java→Python 走共享密钥 `X-AI-Service-Token` + 网络隔离（Python 不暴露公网）；LLM API key 仅在 Python 侧。
* **租户隔离**：Java 转发时携带 `organizationId`，Python 所有检索/过滤都带租户约束。
* **限流 / 成本**：复用 `RateLimitFilter` 对 AI 接口单独限流；`AiUsageRecord` 记录每次调用的 tokens / 耗时 / 模型，用于成本核算与配额管理。
* **脱敏**：Java 转发前可配置敏感字段过滤（如用户邮箱、密钥），Python 侧 Prompt 不含原始敏感数据。
* **可观测**：Python 侧结构化日志；Java 侧记录 AI 调用链；`AiUsageRecord` 为用量看板提供数据源。
* **降级**：LLM 失败 / 超时 / 不可用时，回退到现有启发式 `ChangeRequestImpactAnalyzer`，保证业务可用。
* **Feature flag**：`ai.enabled` 全局开关；`ai.feature.impact-analysis` 单功能开关，支持灰度。

---

## 5. 验证计划 (Verification Plan)

### 5.1 自动化测试
* **Python**：`pytest` 覆盖 `impact_analysis` 路由的 Prompt 构造、SSE 流式输出、结构化结果解析、服务间鉴权。
* **Java**：JUnit 单测覆盖 `AiServiceClient` SSE 透传、`AiUsageRecord` 落库；集成测试跑通 Java↔Python 端到端。
* **前端**：Vitest 单测覆盖 `ai.ts` SSE 封装与 `useAgentStore.analyzeImpact` 真实/mock 切换。

### 5.2 端到端联调
* 三服务联调：React dev `:5173` → Java `:8080` → Python `:8000`。
* 场景：变更详情页点"AI 重新分析"→ 流式渲染 → 结果落库 → 模拟 LLM 失败验证降级到启发式。

### 5.3 验收标准
* 变更影响分析能基于真实项目数据生成结构化结果（受影响项 + 理由 + 置信度）。
* LLM 不可用时自动降级，业务不中断。
* `AiUsageRecord` 能查到完整调用记录（用户/租户/模型/tokens/耗时）。
* Feature flag 可独立关闭 AI 功能而不影响其他模块。

---

## 6. 不在首期范围 (Out of Scope — 二/三期)

* **二期 RAG**：文档/任务/变更全量 embedding 灌入向量库；改造 `SearchController` 支持语义检索 + 关键词混合；Copilot 对话接入项目知识库。
* **三期内容生成**：需求→测试用例、周报/日报、文档润色、提交信息摘要；agentic workflow（多步任务编排）。
