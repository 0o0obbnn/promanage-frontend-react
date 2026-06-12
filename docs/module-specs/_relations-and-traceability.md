# 关联链 / 全局关联面板 — 横切详细设计

> 单列原因:**"项目↔文档↔任务↔变更↔测试 强关联"是 ProManage 的产品护城河(统一可信源)**。它散落在各模块极易做碎,故抽出一份权威横切设计,被各模块详设引用。

## 0. 完备性评估结论
**评分:🔴 当前关联链严重断裂。** 后端用了 3 种不一致的关联机制(FK / CSV / 结构化表),且前端在多处**丢掉了后端已有的关联字段**;文档侧关联/锚点在 V2 更是无表。要兑现"统一可信源",必须前后端统一为一套关系模型 + 一个全局关联面板组件。

## 1. 关系全景(源 → 目标 | 机制 | 现状)
| 关系 | 后端机制 | 现状 | 缺口 |
|---|---|---|---|
| 项目 ⊃ 一切 | `project_id` FK(各表) | ✅ | — |
| 项目成员 → 角色 | `tb_project_member.role_id` → `tb_role` | ✅ | 🔴 FE 另造 ProjectRole 枚举 |
| 任务 → 文档 | `tb_task.document_ids`(**CSV**) | 🟠 单向、非规范 | 🔴 FE 未建模 |
| 变更 → 任务/文档/测试 | `tb_change_request_impact`(impact_type+**impact_target_id**) | 🟠 结构化但 | 🔴 FE 丢 impact_target_id(只存自由文本 modules[]) |
| 测试用例 → 需求/任务 | `tb_test_case.requirement_id` / `task_id` | 🟠 BE 有 | 🔴 FE TestCase 未建模 |
| 测试用例 ↔ 缺陷 | FE linkedBugs;BE 无 bug 表 | 🔴 | BE 无 tb_bug |
| 文档 ↔ 任务/变更/测试 | `tb_document_relation` 实体 | 🔴 V2 无表 | 🔴 FE 也未建模 |
| 文档深度链接(锚点) | `tb_document_anchor` 实体 | 🔴 V2 无表 | 🔴 FE 未建模 |
| 通知/收件箱 → 任意实体 | `related_id` + `related_type` | ✅ 多态 | — |
| 评论 → 实体 | `tb_*_comment`(各域) | 🟠 分散 | — |
| 订阅/关注 → 实体 | `tb_subscription` / `tb_content_follow` | 🟠 | — |

> 三种机制并存:**FK(project/member)、CSV(task.document_ids)、结构化表(change_impact)、多态(notification related_*)**——不统一。

## 2. 统一关系模型(建议)
- 采用**多态关系**作为权威:`relation { sourceType, sourceId, targetType, targetId, relationType, metadata }`(后端补一张通用关联表,或沿用各域结构化表但统一 `*_target_type/_target_id` 命名 + 语义)。
- 前端:一个 `EntityRef = { type: 'project'|'document'|'task'|'change'|'test'|'bug'; id: number; title?: string }` 判别联合 + `useRelations(entityRef)` hook。
- 替代 `task.document_ids` CSV、把 change impact 的 target 暴露为 EntityRef、给 test_case 补 requirement/task EntityRef。

## 3. 全局关联面板(UI 组件)
- 在**所有核心对象详情页固定展示**(PRD §6.2):关联对象分组(文档/任务/变更/测试)+ 一键跳转 + 关联状态实时(WebSocket)。
- 组件:`<RelationPanel entity={ref} />`,内部 `useRelations` + 各类型渲染卡片;支持添加/解除关联(权限内)。
- 变更影响分析复用此面板,额外标注 依据/置信度/采纳-忽略(Track A)。

## 4. 缺口与风险
| 缺口 | 类型 | 处置 |
|---|---|---|
| 关联机制三套不统一 | BE | 🔴 统一为多态关系或统一命名 |
| FE 丢 impact_target_id / test requirement_id+task_id / task document_ids | FE | 🔴 补 EntityRef 建模 |
| 文档 relation/anchor V2 无表 | BE | 🔴 补表 |
| bug 无表 → 用例↔缺陷断 | BE | 🔴 补表或砍 |

## 5. 目标 + 首期取舍
- **首期(用已 backing 的关系)**:通知/收件箱 related_*(✅)、变更 impact→实体(BE 已有结构化表,FE 补建模)、任务↔文档(把 CSV 包装成 EntityRef)。先上 `<RelationPanel>` 骨架。
- **进 flag/待后端**:文档 relation/anchor(无表)、用例↔缺陷(无 bug 表)、统一多态关系表。

> 关联链是"统一可信源"的兑现点。各模块详设的 §4 均挂接本文。BE 硬伤见 `backend-alignment-issues.md`。
