# 变更管理 — 详细设计与完备性评估

> 模板版本:`module-specs` 8 节标准(随本文固化)。证据:FE `src/types/change.ts`+`api/modules/change.ts`;BE `V2.0.0__baseline.sql`(2026-06-10 Supabase 快照)`tb_change_request`/`_approval`/`_impact`。

## 0. 完备性评估结论

**评分:🟢 后端 backing 最完整(三表齐 + 契约 7/7),适合做首期垂直切片样板;但"影响分析"前后端模型完全不同,且状态机存在三套不一致词汇。**
- 最大风险:🔴 **影响分析(产品核心差异化)前后端不可直接对接**——FE 把它建成 4 个自由数组/字符串,BE 是"一段 text + 一张结构化影响表(指向受影响实体 id)";FE 丢了 `impact_target_id`(关联链的真实链接)。
- 次风险:🟠 状态机三套词汇(枚举 8 值 / statistics 词 / PRD 词)不一致;FE 丢弃 BE 的 reason/effort/reviewer/rejection 字段。

## 1. 生命周期覆盖

| 阶段 | 应有 | 现状 | 缺口 |
|---|---|---|---|
| 提交 | 变更请求表单(标题/描述/类型/优先级/原因) | FE/BE 有;BE 有 `reason` FE 无 | 🟠 FE 补 reason |
| 评审/审批 | 评审人 + 多级审批 + 意见 | BE `reviewer_id`+`tb_change_request_approval`;FE `approvals[]` | 🟠 FE 无 reviewer 字段;审批状态 int↔string |
| 影响分析 | 受影响 任务/文档/测试(结构化)+ 依据/置信度 | BE `impact_analysis`(text)+`tb_change_request_impact`(结构化,指向 target);FE `ChangeImpact`(modules/risks/rollbackPlan/testStrategy 自由文本) | 🔴 模型完全不同;FE 丢 `impact_target_id` |
| 实施 | 实施动作 + 工时 | api `implement()`;BE `actual_effort_hours` | 🟠 FE 无 effort 字段 |
| 完成/关闭 | 完成/关闭/取消 + 驳回原因 | api `complete()`;BE `rejected_at`/`rejection_reason` | 🟠 FE 无 rejection 字段 |
| 追溯 | 变更↔受影响实体 双向 | BE `impact_target_id` 可支撑 | 🔴 FE 未建模 → 关联链断 |

## 2. 数据字典 + FE-BE 字段对齐

### ChangeRequest vs `tb_change_request`
| 语义 | FE `ChangeRequest` | BE 列 | 对齐 |
|---|---|---|---|
| 标题/描述 | title/description | title/description | ✅ |
| 类型 | type: `ChangeType`(FEATURE/BUGFIX/OPTIMIZATION/REFACTOR/CONFIG/OTHER) | `change_type` varchar | 🟠 值需对齐 |
| 状态 | status: `ChangeStatus`(8 值字符串) | `status` **integer** | 🟠 int↔string + 值集对齐(见 §3) |
| 优先级 | priority: `ChangePriority`(LOW/MEDIUM/HIGH/CRITICAL) | `priority` **integer** | 🟠 int↔string |
| 发起人 | requesterId/Name/Avatar | `requester_id`(仅 id) | 🟠 名称/头像需 join |
| 项目 | projectId/projectName | `project_id` | ✅ |
| 原因 | ❌ 无 | `reason` text | 🟠 FE 缺 |
| 评审人 | ❌ 无 | `reviewer_id`/`approved_by` | 🟠 FE 缺 |
| 工时 | ❌ 无 | `estimated_effort_hours`/`actual_effort_hours` | 🟠 FE 缺 |
| 驳回 | ❌ 无 | `rejected_at`/`rejection_reason` | 🟠 FE 缺 |
| 排期/完成 | scheduledAt/completedAt | (无 scheduled 列;`approved_at`) | 🟠 排期无 BE 列 |
| 影响 | impact: `ChangeImpact`(嵌套) | `impact_analysis` text + 独立表 | 🔴 见下 |
| 审批 | approvals: `ChangeApproval[]` | `tb_change_request_approval` | 🟠 见下 |

### ChangeImpact(🔴 核心冲突)
- FE:`{ modules: string[]; risks: string[]; rollbackPlan: string; testStrategy: string }`(全自由文本,无实体链接)。
- BE:① `tb_change_request.impact_analysis`(单段 text);② `tb_change_request_impact`:`{ impact_type, impact_target_id(bigint), impact_description }`——**结构化、指向受影响实体的 id**。
- 结论:🔴 FE 的 rollbackPlan/testStrategy/risks 在 BE 无列;BE 的 `impact_target_id`(关联链真实链接)在 FE 无。**这是产品差异化能力,必须前后端重新对齐成同一模型**(建议采用 BE 的结构化 impact 行 + 保留 rollback/test 作为变更请求附加字段)。

### ChangeApproval vs `tb_change_request_approval`
| FE | BE | 对齐 |
|---|---|---|
| changeId | change_request_id | ✅ |
| approverId/Name/Avatar | approver_id | 🟠 名称需 join |
| status: 'PENDING'\|'APPROVED'\|'REJECTED' | `approval_status` **integer** | 🟠 int↔string |
| comment | approval_comment | ✅ |
| —(无) | approved_at | 🟠 |

## 3. 状态机(🟠 三套词汇需统一)

- **FE 枚举 `ChangeStatus`(8)**:DRAFT / SUBMITTED / UNDER_REVIEW / APPROVED / REJECTED / IMPLEMENTED / CLOSED / CANCELLED。
- **FE `ChangeStatistics` 词**:pending / reviewing / approved / implementing / completed / rejected(与枚举不一致:implementing/completed vs IMPLEMENTED/CLOSED)。
- **PRD 词**:草稿→待审批→评估中→已批准/驳回→已关闭。
- **BE**:`status` integer(取值集需读 service 常量确认)。
- **建议规范状态机**(统一,Zod 校验,int↔string 映射表集中一处):
  `DRAFT → SUBMITTED → UNDER_REVIEW →(APPROVED → IMPLEMENTING → IMPLEMENTED)/ REJECTED → CLOSED`,可 `CANCELLED`。api 动作 `approve/implement/complete` 对应跃迁。

## 4. 关联 / 追溯

- 变更是关联链的"引擎":一次变更 → `tb_change_request_impact` 的多行(impact_type + impact_target_id)指向受影响的 任务/文档/测试。
- 🔴 FE 当前只有自由文本 modules[],无法点击跳转到受影响实体 → 关联链断。**目标**:impact 行渲染为可跳转的关联卡片(挂 `_relations-and-traceability.md`),展示依据/置信度(Track A),可采纳/忽略。

## 5. 缺口与风险

| # | 缺口 | 类型 | 首期处置 |
|---|---|---|---|
| 1 | 影响分析模型 FE≠BE,FE 丢 impact_target_id | 契约 | 🔴 前后端对齐为结构化 impact 行 |
| 2 | 状态机三套词汇 | FE+契约 | 🟠 定规范机 + int↔string 映射 + Zod |
| 3 | FE 丢 reason/effort/reviewer/rejection | FE | 🟠 补字段 |
| 4 | 枚举 string vs int(status/priority/approval_status/change_type) | 契约 | 🟠 边界 adapter |
| 5 | requester/approver 仅 id,需名称/头像 | 契约 | 🟠 BE 补 join 或 FE 二次查询 |
| 6 | scheduledAt 无 BE 列 | BE | 🟠 BE 补或 FE 去除 |

## 6. 目标设计 + 首期取舍

- **目标态**:统一状态机;impact 采用结构化行(指向实体)+ rollback/test 作为请求字段;审批流支持多级;影响分析以 Track A 方式呈现(依据/置信度/采纳-忽略)。
- **首期(契约齐,做)**:列表/详情/创建/审批/实施/完成、统计、状态流转 UI。先把 status/priority/approval 的 int↔string adapter + Zod schema 定死(作全仓范式样板)。
- **进 flag/待对齐**:结构化影响分析(等前后端对齐 impact 模型后再做可跳转关联);LLM 语义影响(Track B)。

## 7. 旧版(Vue)对照

- `src/views/change/index.vue` **1333 行**(巨型 SFC)、`useChangeView.ts` 自带第三套分页、直接 `import 'ant-design-vue'` 弹窗。
- React 应:容器/展示拆分;数据走 `useChangeQuery/useChangeMutation`(TanStack Query);通知走单一层;impact 渲染为关联卡片组件。

---
> 本模块 BE 硬伤已汇入 `backend-alignment-issues.md`:影响分析模型对齐、status 取值集公开、requester/approver 名称 join、scheduled 列。
