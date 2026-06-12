# 我的工作台 / 仪表盘 — 详细设计与完备性评估

> 证据:FE `types/{dashboard,workspace}.ts`+`api/modules/{workspace,dashboard}.ts`;BE 聚合型(`tb_subscription`/`tb_content_follow`/`tb_user_event`/`tb_user.preferences`,无工作台自有表,合理)。

## 0. 完备性评估结论
**评分:🟡 聚合型,设计合理但需 config 化 + 落实埋点。** 最大风险:🔴 **旧版 11 个画像工作台 ~3500 行、60-70% 重复**——React 必须做成"1 个壳 + 画像 config + 权限过滤 widget"(D1),否则把最大的重复债搬进来。次:🟠 Analytics 数据分析 0/4;画像 portfolio 端点实现度待核。

## 1. 能力覆盖
| 能力 | 现状 | 缺口 |
|---|---|---|
| 个人工作台(待我处理/我的关注/最近/动态流) | FE `workspaceApi`(getDashboard/getPendingAction/getRecentDocument/getActivityStream/getSubscriptionFeed) | — |
| 个性化卡片 + 排序 | FE getCard/`saveCardOrder` | 🟠 排序偏好存 `tb_user.preferences` |
| 按画像的工作台 | FE `dashboard` api 7 端点(Exec/Dev/Pm/Qa/Vendor/Auditor/Customer) | 🟠 实现度待核;外部画像 flag |
| 指标/趋势/钻取 | 部分 | 🟠 Analytics 0/4 |
| 北极星埋点 | BE `tb_user_event`(event_name/properties_json/team_id) | 🟠 FE 需落埋点(带 team/project/user/role/source_page) |

## 2. 数据/类型
- 无自有表;数据来自各域聚合 + `tb_subscription`(订阅)/`tb_content_follow`(关注)/`tb_user_event`(埋点)。
- FE 画像 portfolio 类型(`ExecPortfolio`/`DevTaskFlow`/`PmFeedbackAggregate`/`QaLab`/`VendorScope`/`AuditorTimeline`/`CustomerHealth`)= 各画像 widget 数据形;`WorkspaceDashboard`/`WorkspaceCard`/`PendingActions`/`SubscriptionFeedItem` = 通用聚合。
- 🟠 字段对齐主要在"聚合响应 schema",非单表;每个 portfolio 端点需 Zod schema。

## 3. D1 落地(本模块核心)
- **1 个 `<Workbench>` 壳**(header + grid + loading/empty/skeleton + 可选 DnD)。
- **每画像一个 config**:`{ widgets: WidgetSpec[] }`;widget = 小型数据驱动组件(各自 `useXxxQuery`)。
- 画像默认布局由 `useEffectiveRole` 决定;**widget 可见性由权限过滤**(不是画像写死)。
- 卡片排序:`saveCardOrder` → `tb_user.preferences`。

## 4. 关联 / 追溯
- 工作台聚合 任务/变更/文档/通知;PendingActions = 跨模块待办;点击跳转关联实体。详见 `_relations-and-traceability.md`。

## 5. 缺口与风险
| 缺口 | 类型 | 首期处置 |
|---|---|---|
| 旧版 11 工作台重复 | FE | 🔴 config 化壳 |
| Analytics 0/4 | BE | 🟠 进 flag |
| 画像 portfolio 端点实现度 | BE | 🟠 核实;外部画像 flag |
| 埋点未落 | FE | 🟠 关键行为埋点 |

## 6. 目标设计 + 首期取舍
- **首期(做)**:`<Workbench>` 壳 + 内部画像(PM/Dev/QA/Exec)config + 核心 widget(我的任务/待审批变更/最近文档/动态流)+ 卡片排序 + 北极星埋点。
- **进 flag**:外部画像门户、Analytics 高级钻取。

## 7. 旧版(Vue)对照
- `dashboard/components/` 8 个工作台 ~6200 行(`PMWorkbench` 1428 死代码、`AIDraftOverlay` 1160);Sortable/keyframes 重复 3-6 次。React 端 11 个工作台已搬入(含 `PMWorkbench`/`ViewerWorkbench`)→ **删冗余,config 化**。

> BE 硬伤汇入 issues:画像 portfolio 端点实现度核实、Analytics 端点、埋点聚合通路。
