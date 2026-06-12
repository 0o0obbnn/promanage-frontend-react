# React 重构范围切片(现行规格 v1)

> **目的**:把已拍板的 3 项方向决策落成 React 首期"建造基线"——补上 `PRODUCT-DIRECTION-REVIEW.md` 缺陷 D 指出的"重构无现行规格"。配套:`PRODUCT-DIRECTION-REVIEW.md`(为什么)、`ARCHITECTURE-REVIEW.md`(怎么做)、`CLAUDE.md`(编码规则)。
> **状态**:v1 / 2026-06-12 / 待团队在评审后转正。

## 决策记录(2026-06-12 已拍板)

| # | 决策 | 选择 |
|---|---|---|
| D1 | 角色模型 | **RBAC 为权威基线,职能画像作派生视图** |
| D2 | AI 范围 | **只做 Track A 启发式;Track B 仅留功能开关入口** |
| D3 | 首期范围 | **锁定 9 个核心页 + 后端已验证契约;缺失能力进 feature flag** |

---

## 一、角色模型(D1)

**两条正交的轴,分开建模:**

- **权限轴(RBAC)= 唯一 gating 依据,后端权威。** 前端只消费权限串/角色判断,绝不自己发明权限语义。
- **画像轴(Persona)= 派生的"默认工作台视图",不参与 gating。** 画像只决定默认布局,内容由权限过滤的 widget 组合而成(落到 `ARCHITECTURE-REVIEW` 的"1 个 `<Workbench>` 壳 + config")。

**映射(画像 → 默认视图;权限 → 能看到哪些 widget):**

| 画像(默认视图) | 典型 RBAC 权限面 | 首期是否做 |
|---|---|---|
| 项目经理 / 产品 | PROJECT_ADMIN 级:项目、变更、文档、指标 | ✅ |
| 开发 | PROJECT_MEMBER 级:我的任务、文档、变更影响 | ✅ |
| 测试 | PROJECT_MEMBER + 测试权限:用例、执行、缺陷 | ✅ |
| 高层 | 跨项目只读指标/风险 | ✅(可先用 PM 视图裁剪) |
| 系统管理员 | SUPER_ADMIN / ORG_ADMIN:管理台 | ✅(管理台) |
| 外部 供应商/审计/客户 | 受限只读 + 隔离 | ❌ 进路线图(见下) |

**⚠️ 前置依赖(必须先和后端对齐,否则 D1 落不干净):**
经核验,**后端角色权威本身尚未规范化**——`V2.0.0__baseline.sql` 只建 `tb_role` 表、**生产无角色种子**(只有 H2 dev bootstrap 里 MERGE);源码里的 `ROLE_*` 码混乱且重复:`ROLE_USER`/`ROLE_ADMIN`(泛 RBAC)与 `ROLE_DEVELOPER`/`ROLE_PM`/`ROLE_PROJECT_MANAGER`/`ROLE_MANAGER`(三个"经理"变体!)、`ROLE_QA`/`ROLE_TESTER`(重复)并存。
- **根因结论**:RBAC vs 画像的混淆**不只是前端问题,后端 role 码也混**。所以"RBAC 基线"要真正干净,需后端先**规范化 `tb_role`**(一套生产种子 + 单一 roleCode 词汇,去重 QA/TESTER、PM/PROJECT_MANAGER/MANAGER)。
- **前端的过渡做法**:在边界加一个**归一化 adapter**(脏 `roleCode` → 干净的前端角色字面量联合 `UserRole`),Zod 校验;**禁止**像 Vue 那样 `roleCode.substring(5)`。后端规范化后,adapter 收敛为恒等映射。
- **删除幽灵角色**:`VIEWER`、`TESTER`(=QA)、`PRODUCT_MANAGER`/`PROJECT_MANAGER` 二义——只保留有真实权限面 + UI 的角色。

---

## 二、AI 范围(D2)

**只做 Track A(启发式 + 人工确认),与 `产品执行口径` 对齐:**

| 保留(Track A) | 删除 / 不移植 |
|---|---|
| 启发式变更影响分析的**可信呈现**(影响对象、命中依据、置信度、采纳/忽略) | `useAgentStore.ts`(**712 行拟真自主 Agent**:CoT 动画、HIL 审批、what-if、周报起草) |
| 推荐结果**可编辑/可采纳/可忽略**;高风险动作二次确认 | 任何"AI 自动决策 / LLM 已落地"的文案与拟真交互 |
| Track B 仅留**功能开关入口**(无后端则隐藏) | 把 agent 当成数据主干 god-store |

> 文案口径:用"启发式分析/智能辅助/推荐结果",不宣称自主 AI。

---

## 三、首期范围(D3)——9 核心页 × 契约闸门

契约状态取自 `ProManage_Deep_Analysis_Report` §4(2026-05 审计,完全合规率 50%)。**首期只做"契约就绪"的页;弱契约页先做最小可用,缺失能力进 flag。**

| 页面 | 后端端点(实现/总) | 首期范围 | 备注 |
|---|---|---|---|
| Tasks `/tasks` | 7/7(2 不匹配) | ✅ 全量 | 先对齐 2 个路径/参数不匹配 |
| Changes `/changes` | 7/7(1 不匹配) | ✅ 全量 | 变更流转 + 影响分析(Track A) |
| Projects `/projects` | 7/8(2 不匹配) | ✅ 全量 | 缺成员角色更新 1 个 PUT |
| Documents `/documents` | 6/10(缺 4) | ⚠️ 核心 | 预览/锚点已就绪;**附件/关联 4 端点缺**→ flag |
| Test `/test` | 5/6(缺 1,1 不匹配) | ⚠️ 核心 | 用例/执行先行 |
| Dashboard `/dashboard` | 工作台聚合已就绪 | ✅ 角色视图 | 用 D1 的 widget 组合 |
| Notifications `/notifications` | **2/7**(缺 3,2 不匹配) | ⚠️ 最小 | 仅列表/已读;规则引擎/摘要 → flag |
| Search `/search` | 1/2(DB 非 ES) | ⚠️ 最小 | 基础检索;全文/多值过滤 → flag(待 ES) |
| Feed `/feed` | 订阅 feed 已就绪 | ✅ 基础 | — |

**路线图(flag,不进生产导航,不造 404):** Analytics 数据分析(0/4)、Subscriptions 订阅(0/4)、ES 全文搜索、协同编辑/多光标、外部角色门户、移动端/PWA。

**建议建造顺序**:① 地基(见下)→ ② Tasks → Changes → Projects(契约最齐)→ ③ Documents/Test 核心 → ④ Dashboard 角色视图 → ⑤ Notifications/Search/Feed 最小版。每页:`Zod schema → adapter → useXxxQuery/useXxxMutation → 页面`,组件只用 hooks。

---

## 四、跨团队前置事项(blocker,需先推动)

1. **后端角色规范化**(阻塞 D1 干净落地):一套生产 `tb_role` 种子 + 单一 roleCode 词汇 + 去重。前端先用边界 adapter 兜底。
2. **契约对齐**(阻塞 D3):修 12 个不匹配端点;用仓库 `contract-diff` skill 在 controller / `api/modules/*.ts` 变更后守门。
3. **AI 口径统一**:更新 `PRODUCT.md` 措辞,使其与 `产品执行口径`(Track A)一致,消除"自动决策"表述。

---

## 五、首期"完成"基线(Definition of Done)

- 角色:`UserRole` 为字面量联合;边界 adapter + Zod 校验 roleCode;无 `substring`、无幽灵角色。
- 数据:每个首期页用 TanStack Query(`useQuery`/`useMutation`);Zustand 不缓存服务端数据;`request.ts` 不弹 toast,错误走单一层。
- 质量:`any`/`as` 不新增(向 0 收敛);`--max-warnings 0`;无 `console.*`;关键纯逻辑(adapter/hooks)有测试。
- 范围:导航只含已就绪页;flag 能力不出现在生产导航。
