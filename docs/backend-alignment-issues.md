# 后端对齐硬伤清单(前后端联调 Issue)

> 来源:9 个模块字段级详设核验(`docs/module-specs/*.md`)。证据为 FE `types/*`+`api/modules/*` × BE `V2.0.0__baseline.sql`(2026-06-10 Supabase 快照)`@TableName` 实体 × Controller 清单。**这些是"功能设计完善"的前置项——多数非前端单边可解。**

## P0 — 阻塞(数据地基 / 核心差异化)

| # | 现象 | 影响 | 建议 | 模块 |
|---|---|---|---|---|
| 1 | V1→V2 迁移未补齐:`tb_document_comment/_folder/_relation/_anchor/_edit_sessions/_upload_sessions`、`tb_folder_shares`、`tb_comment`、`tb_content_follow` 实体存在但 V2 无建表(仅归档 V1) | 文档评论/目录/**关联链**/锚点/协同/续传/共享 在当前 schema 无持久化 | 确认 V2 迁移状态;补这些表 | 文档/Feed |
| 2 | `Bug`、`TestPlan`、`Sprint` 无实体无表(BugController/TestPlanController 悬空;tb_task 无 sprint_id) | 缺陷管理/测试计划/敏捷迭代 前端无法落地 | 定实体+表,或明确砍掉(前端进 flag) | 测试/任务 |
| 3 | 角色权威未规范化:无生产 `tb_role` 种子;`ROLE_*` 码混乱重复(ROLE_QA/ROLE_TESTER、ROLE_PM/ROLE_PROJECT_MANAGER/ROLE_MANAGER) | RBAC 基线不干净,前端只能 adapter 兜底 | 一套生产种子 + 单一 roleCode 词汇 + 去重 | 认证/权限 |
| 4 | 变更影响分析模型 FE≠BE:FE 自由文本 `modules/risks/rollbackPlan/testStrategy`;BE `impact_analysis` text + `tb_change_request_impact(impact_target_id)` | 产品核心差异化不可对接;关联链断 | 统一为结构化 impact 行(指向实体)+ rollback/test 作请求字段 | 变更 |
| 5 | 关联机制三套不统一(FK / `task.document_ids` CSV / change_impact 结构化 / notification 多态) | 关联链做碎、难统一面板 | 统一多态关系或统一命名;暴露 target 为 EntityRef | 横切 |
| 6 | 通知:规则模型 FE≠BE;端点仅 2/7 实现 | 规则/摘要/批量 不可用 | 统一规则模型;补端点 | 通知 |
| 7 | 组织:表名 `organizations`(非 tb_ 前缀)、双审计(`organization_audit_logs` vs `tb_audit_log`);FE 无 Organization 模型 | 多租户建模缺失/不一致 | 统一命名与审计;FE 补模型 | 认证/组织 |

## P1 — 重要(字段/契约对齐)

| # | 现象 | 建议 | 模块 |
|---|---|---|---|
| 8 | 全模块枚举 **string(FE) vs integer(BE)**:status/priority/severity/result/approval_status/change_type… | 公开各枚举取值集常量;前端边界 adapter + Zod | 全部 |
| 9 | 契约 12 处不匹配(`POST→GET /auth/me`、`/notifications` vs `/notifications/list`、`mark-all-read` vs `read-all`、search suggestions…) | 逐条修;`contract-diff` skill 守门 | 多模块 |
| 10 | 缺列:project `actual_start_date`/`is_public`/`allow_join`;document `reviewer_id`/`download_count`/`tags`;notification `priority`/`sender`/`link`/`readAt`;change `scheduled_at` | BE 补列 或 FE 去字段(逐项决策) | 项目/文档/通知/变更 |
| 11 | task 双进度冗余(`completion_percentage` + `progress_percentage`);子任务 vs `tb_task_check_item` 语义 | 去冗余统一 `progress`;明确子任务=子 Task vs 检查项 | 任务 |
| 12 | 关系/列表仅返回 id(requester/assignee/approver/owner 无名称头像) | BE 补 join 字段 或 约定前端二次批量查询 | 多模块 |
| 13 | 计数依赖派生(project/task/test 统计) | BE 提供聚合端点 | 多模块 |
| 14 | 搜索 ES 未落地(DB 检索);suggestions 契约不匹配;无多值过滤 | ES 全文落地;修 suggestions | 搜索 |
| 15 | document `name` vs `title` 命名漂移(FE 内部也不一致) | 统一 `title` | 文档 |

## 用法
- 本清单为前后端联调的 backlog;按 P0→P1 推进。
- 每次 Controller / `api/modules/*.ts` 变更后跑 `contract-diff` skill 检测漂移。
- 前端在对应表/契约就绪前,相关能力进 `feature flag`,不进生产导航(避免 404)。
