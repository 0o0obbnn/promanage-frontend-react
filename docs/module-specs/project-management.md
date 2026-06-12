# 项目管理 — 详细设计与完备性评估

> 证据:FE `types/project.ts`+`api/modules/project.ts`;BE `tb_project`/`_member`/`_activity`(V2 baseline)。

## 0. 完备性评估结论
**评分:🟢 基本对齐,可进首期。** 最大问题:🔴 **项目成员角色被两种不兼容方式建模**——BE `tb_project_member.role_id` 是指向全局 `tb_role` 的 FK,FE 却另造了一个 `ProjectRole` 枚举(OWNER/ADMIN/MEMBER/GUEST)。次:🟠 `isPublic/allowJoin/actualStartDate` 在 BE 无列。

## 1. 生命周期覆盖
| 阶段 | 现状 | 缺口 |
|---|---|---|
| 创建/编码唯一 | ✅ `createProject`/`checkProjectCode`;BE `code` UNIQUE | — |
| 进行→暂停→完成→归档/恢复 | ✅ `archive/restore`;ProjectStatus 5 值 | 🟠 BE `status` int 取值集需确认含 SUSPENDED |
| 成员 加入/角色/移除 | ✅ 三 api;BE `tb_project_member` | 🔴 角色模型冲突(见 §2) |
| 统计/组合视图 | ✅ `getProjectStatistics`/`getProjectPortfolio` | ⚠️ 统计为派生 |
| 多视图(看板/列表/时间线/甘特) | 见任务模块 | — |

## 2. 数据字典 + FE-BE 对齐

### Project vs `tb_project`
| 语义 | FE | BE | 对齐 |
|---|---|---|---|
| 名称/编码/描述 | name/code/description | name/code/description | ✅ |
| 状态 | status `ProjectStatus`(5) | `status` int | 🟠 int↔string |
| 优先级 | priority(LOW/MEDIUM/HIGH/URGENT) | `priority` int | 🟠 |
| 类型 | type(WEB/APP/SYSTEM/OTHER) | `type` varchar | 🟠 值对齐 |
| 进度 | progress(0-100) | `progress` int | ✅ |
| owner | ownerId/ownerName | `owner_id`(仅 id) | 🟠 名称 join |
| 日期 | startDate/endDate/actualEndDate/**actualStartDate** | start_date/end_date/actual_end_date | 🟠 **actualStartDate 无 BE 列** |
| 图标/色 | icon/color | icon/color/**cover_image** | 🟠 BE 多 cover_image,FE 未用 |
| 标签 | (无) | `tags` CSV | 🟠 |
| 公开/允许加入 | isPublic/allowJoin | ❌ 无 | 🔴 FE 字段无 BE 支撑 |
| 计数 | memberCount/taskCount/documentCount | (派生) | ⚠️ 需后端聚合 |

### ProjectMember vs `tb_project_member`(🔴 角色双模型)
| FE | BE | 对齐 |
|---|---|---|
| roleId/roleName/roleCode | `role_id`(FK→tb_role) | ✅ |
| **projectRole**: `ProjectRole`(OWNER/ADMIN/MEMBER/GUEST) | ❌ 无此列 | 🔴 FE 臆造的项目级角色枚举,BE 用全局 role FK |
| status | `status` int | 🟠 |
| join | joinedAt | `join_time` | ✅ |

> 🔴 **必须拍板**:项目成员角色到底是"全局 RBAC 角色的 FK"(BE 现状)还是"项目内固定四档 OWNER/ADMIN/MEMBER/GUEST"(FE)?这正是方向评审 D1"RBAC vs 画像"在项目层的复现。建议:权限用 role_id(后端权威),`ProjectRole` 仅作展示派生或删除。

### ProjectActivity vs `tb_project_activity` ✅(metadata jsonb 可承载 FE 扩展)
### ProjectStatistics:全派生(无表),BE 需提供聚合端点。

## 3. 状态机
- ProjectStatus:`PLANNING → ACTIVE →(SUSPENDED)→ COMPLETED → ARCHIVED`(可 restore)。BE `status` int,需确认 5 值齐全 + 映射表。
- Member `status` int(正常/待审/移除?)需 BE 公开取值。

## 4. 关联 / 追溯
- Project = 一切的容器:task/document/change/test 均挂 `project_id`。
- Member.role_id → tb_role(权限来源)。详见 `_relations-and-traceability.md`。

## 5. 缺口与风险
| 缺口 | 类型 | 首期处置 |
|---|---|---|
| 成员角色双模型(role_id vs ProjectRole) | FE+契约 | 🔴 拍板,统一到 role_id |
| isPublic/allowJoin/actualStartDate 无 BE 列 | BE/FE | 🟠 BE 补列 或 FE 去字段 |
| status/priority/type enum int↔string | 契约 | 🟠 adapter+Zod |
| 计数依赖派生 | BE | 🟠 BE 聚合端点 |

## 6. 目标设计 + 首期取舍
- **首期(做)**:项目 CRUD/归档/恢复、成员管理(用 role_id)、统计卡、列表/详情。enum adapter+Zod 复用变更样板。
- **进 flag/待定**:isPublic/allowJoin(社交化加入)、组合视图高级钻取。

## 7. 旧版(Vue)对照
- `views/project/` **30 个文件**(最大域);`Detail.vue` 624 行、`ProjectDocumentList.vue` 588、`ProjectCard.vue` 555。
- React:容器/展示拆分;成员/统计/视图各为独立组件 + hooks;角色用 role_id。

> BE 硬伤汇入 issues:`actual_start_date`/`is_public`/`allow_join` 列、project_member 角色模型对齐、status 取值集、计数聚合端点。
