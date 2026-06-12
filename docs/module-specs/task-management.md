# 任务管理 — 详细设计与完备性评估

> 证据:FE `types/task.ts`+`api/modules/task.ts`;BE `tb_task`/`_activity`/`_attachment`/`_check_item`/`_comment`/`_dependency`/`_time_tracking`(V2 baseline)。

## 0. 完备性评估结论
**评分:🟡 backing 很全(7 张相关表),但有 4 处结构性问题。** 最大风险:🔴 **Sprint 零后端**(`tb_task` 无 `sprint_id`、无 `tb_sprint` 表、无实体),前端 Sprint 全套不可落地。其余:🔴 任务↔文档链接 `document_ids` 前端未建模;🟠 双进度字段(前后端都有);🟠 子任务 vs 检查项概念缠绕。

## 1. 生命周期覆盖
| 阶段 | 现状 | 缺口 |
|---|---|---|
| 创建/编辑/分配 | ✅;BE 齐 | 🟠 enum int↔string |
| 状态流转 | ✅ `updateTaskStatus`;7 值 | 🟠 BE status int 取值集 |
| 进度/工时 | ✅ estimatedHours/actualHours;BE 有 `tb_task_time_tracking`(工时条目) | 🟠 FE 仅标量,未建模工时条目 |
| 子任务/检查项 | FE `SubTask`+`Task.parentId`;BE `parent_task_id`+`tb_task_check_item` | 🔴 概念缠绕(见 §2) |
| Sprint/迭代 | FE 全套 + api | 🔴 **零后端** |
| 评论/附件/活动/依赖 | ✅;BE 四表齐 | 🟠 依赖类型 FE 未建模 |
| 多视图(看板/列表/甘特) | FE `TaskColumn`/`GanttTask`/`TaskViewMode` | — |

## 2. 数据字典 + FE-BE 对齐

### Task vs `tb_task`
| 语义 | FE | BE | 对齐 |
|---|---|---|---|
| 标题/描述 | title/description | title/description | ✅ |
| 状态 | status `TaskStatus`(7:TODO/IN_PROGRESS/TESTING/DONE/CANCELLED/BLOCKED/CLOSED) | `status` int | 🟠 int↔string + 值集 |
| 优先级 | priority(4) | `priority` int | 🟠 |
| 类型 | (无) | `task_type` | 🟠 FE 缺 |
| 负责人/报告人 | assignee/assigneeId/reporter/reporterId | assignee_id/reporter_id | 🟠 名称 join |
| 父任务 | parentId | `parent_task_id` | ✅ |
| 日期 | startDate/dueDate | start_date/due_date/**completed_date** | 🟠 FE 无 completedDate |
| 工时 | estimatedHours/actualHours | estimated_hours/actual_hours(numeric) | ✅ |
| 进度 | **progress + progressPercentage** | **completion_percentage + progress_percentage** | 🟠 **双字段冗余(两端都是)** |
| 标签 | tags string[] | `tags` CSV | 🟠 |
| **关联文档** | ❌ 无 | **`document_ids` CSV** | 🔴 FE 丢任务↔文档链接(关联链) |
| Sprint | sprintId/sprintName | ❌ 无 sprint_id | 🔴 零后端 |
| 计数聚合 | subtaskCount/completedSubtasks/attachmentCount/commentCount | (派生) | ⚠️ 后端聚合 |

### 子任务 / 检查项(🔴 概念缠绕)
- FE:`SubTask{ taskId, title, completed, assignee }`(轻量)+ `Task.parentId`(全任务子级)。
- BE:`parent_task_id`(子级=完整 Task)+ `tb_task_check_item{ content, is_completed, sort_order }`(清单项)。
- 结论:FE 的 `SubTask` 形态更像"检查项",却挂在"子任务"名下;同时 `parentId` 又指向完整子任务。**须拍板**:子任务=完整子 Task(parent_task_id)?清单=检查项(check_item)?二者分开建模,别混。

### 其它实体
- TaskComment ✅ `tb_task_comment`(parent_comment_id 支持楼中楼)。
- TaskAttachment ✅ `tb_task_attachment`(is_image)。
- TaskActivity ✅ `tb_task_activity`(old_value/new_value)。
- 依赖:BE `tb_task_dependency`(depends_on_task_id, dependency_type=FINISH_TO_START);FE 仅 `GanttTask.dependencies: number[]`,🟠 无依赖类型。
- 工时:BE `tb_task_time_tracking`(work_date/start/end/description);FE 未建模 → 🟠。

## 3. 状态机
`TODO → IN_PROGRESS →(TESTING)→ DONE`,旁路 `BLOCKED`/`CANCELLED`/`CLOSED`。BE int,需公开取值集 + 映射。
> 清理建议:两端都删一个冗余进度字段,统一 `progress(0-100)`。

## 4. 关联 / 追溯
- 任务↔文档:BE 用 `tb_task.document_ids`(CSV),FE 未建模 → 🔴 补上(关联链)。
- 任务↔变更/测试:被变更 impact、测试用例 task_id 反向引用。详见 `_relations-and-traceability.md`。

## 5. 缺口与风险
| 缺口 | 类型 | 首期处置 |
|---|---|---|
| Sprint 零后端 | BE | 🔴 后端补 tb_sprint+sprint_id,否则 Sprint 进 flag |
| document_ids FE 未建模 | FE | 🔴 补任务↔文档链接 |
| 双进度字段 | FE+BE | 🟠 统一为 progress |
| 子任务/检查项缠绕 | FE+契约 | 🟠 拍板分开建模 |
| 工时条目/依赖类型 FE 缺 | FE | 🟠 补 |
| enum int↔string | 契约 | 🟠 adapter+Zod |

## 6. 目标设计 + 首期取舍
- **首期(做)**:任务 CRUD/状态/分配/进度/评论/附件/活动/批量、看板/列表视图、任务↔文档关联、子任务(先按 check_item 清单实现)。
- **进 flag**:Sprint(待后端表)、甘特(懒加载 dhtmlx)、工时条目、依赖类型。

## 7. 旧版(Vue)对照
- `TaskDetailDrawer.vue` **1509 行**(全仓最大 SFC)、`KanbanView.vue` 586、`task/index.vue` 557。
- React:Drawer 拆为 容器 + 标签页子组件;数据 `useTaskQuery/useTaskMutation`;拖拽看板独立组件。

> BE 硬伤汇入 issues:tb_sprint + tb_task.sprint_id、双进度去冗余、status 取值集、子任务/检查项语义、计数聚合端点。
