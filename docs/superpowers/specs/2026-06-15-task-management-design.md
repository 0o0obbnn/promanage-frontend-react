# 任务管理模块设计规范 (Task Management Design Spec)

* **设计日期**: 2026-06-15
* **设计范围**: 个人任务大盘 (`/tasks`)、项目详情任务 Tab (`ProjectDetail` 中的 tasks/kanban 视图)、任务详情侧滑抽屉 (`TaskDetailDrawer`)。
* **技术决策**: 遵循 Persona-based 双维度视图分工，屏蔽 Sprint/敏捷迭代（当前进入 feature flag 隐藏）。

---

## 1. 架构与数据流设计 (Architecture & Data Flow)

### 1.1 边界校验与契约归一化 (Zod Schemas & Adapters)
通过定义规范的 TypeScript 类型和 Zod Schema，实现前后端数据流的双向归一化适配。

* **文件路径**: `src/schemas/task.ts` & `src/lib/task-adapter.ts`
* **状态值与优先级映射**:
  * 后端状态整型与前端字符串枚举映射关系：
    * `0` ⇄ `TODO`
    * `1` ⇄ `IN_PROGRESS`
    * `2` ⇄ `TESTING`
    * `3` ⇄ `DONE`
    * `4` ⇄ `CANCELLED`
    * `5` ⇄ `BLOCKED` / `CLOSED` (两端合并降级处理)
  * 后端优先级整型与前端字符串联合映射关系：
    * `1` ⇄ `LOW`
    * `2` ⇄ `MEDIUM`
    * `3` ⇄ `HIGH`
    * `4` ⇄ `URGENT`
* **多值及非标类型处理**:
  * 标签属性：前端 `string[]` 与后端 CSV `tags` 字符串的双向序列化反序列化。
  * 关联文档：转换 `document_ids` 以对齐任务与知识库之间的追溯链路。

### 1.2 数据流动分层
* **Server State (TanStack Query)**:
  * 列表获取：`useQuery` 绑定后端 `/api/v1/projects/{projectId}/tasks` 获取项目级数据，绑定 `/api/v1/tasks` 获取个人全局数据。
  * 列表操作与卡片更新：采用 `useMutation` 完成 `createTask`、`updateTask`。在改变任务状态时触发乐观更新 (Optimistic Update)，若失败则自动回滚至缓存前状态。
* **Client State (Zustand)**:
  * 仅存储抽屉的显示状态、当前活跃的 `activeTaskId`。
* **URL State (React Router)**:
  * 视图模式 `view` (`list` 或 `kanban`)，以及筛选关键字、筛选状态、指派人等筛选参数全部存在 URL Search Params 中，实现深度链接分享与回退不丢失状态。

---

## 2. 组件与页面布局设计 (Components & Layout Design)

### 2.1 全局个人任务面板 (`/tasks`)
* **个人画像视角**：专为**开发、测试、运维**设计的个人执行台，默认仅展示分配给当前登录用户的任务（`assigneeId = currentUser.id`）。
* **进度统计卡片**：位于顶部，显示当前用户的待办任务数、进行中任务数、今日到期数及延期率，配备 sleek 渐变边框描边与现代冷色调阴影。

### 2.2 项目详情任务 Tab
* **任务过滤工具栏 (`TaskFilterBar`)**：
  * 支持输入框检索任务标题或 ID。
  * 支持负责人、优先级、状态的多选筛选。
  * 右侧提供 List/Kanban 视图的一键切换。
* **高密度任务列表 (`TaskListView`)**：
  * 使用扁平化表格排列任务。行高与操作按钮高度完全标准化为紧凑级 `h-8` (32px)，确保视觉平整对称。
* **分栏任务看板 (`TaskKanbanView`)**：
  * 横向划分为 `TODO`、`IN_PROGRESS`、`TESTING`、`DONE/CLOSED` 4 个分栏。
  * 任务卡片在悬浮时触发 `border-zinc-700/80` 呼吸灯发光，底色为半透明 `bg-zinc-900/40`。

### 2.3 任务详情抽屉 (`TaskDetailDrawer`)
* **基本信息编辑**：标题、截止日期、工时可在抽屉内以 inline-edit 形式保存。
* **描述贴图与协同讨论**：
  * 支持缺陷详细描述和讨论输入框直接 `Ctrl+V` / `Cmd+V` 粘贴图片。
  * 贴图后在输入框底部横向渲染缩略图预览条（带有红色 X 删除键），提交时在文字后拼接 markdown 插入图片链接。
* **子任务 Checklist**：
  * 轻量级清单式展现子任务，支持快速增加新清单行和一键勾选切换完成状态（`toggleSubTaskComplete`）。
* **活动追踪日志**：
  * 在底部展示由 `TaskActivity` 驱动的流转记录，确保流程具备全周期可追溯的审计功能。

---

## 3. 异常处理与验证测试计划 (Error Handling & Verification Plan)

### 3.1 异常降级与一致性保障
* **数据异常降级**：若后端返回了未定义的数值，前端通过 Zod schema 默认降级为 `TODO` 和 `MEDIUM`，不产生抛错崩溃。
* **网络失败回滚**：任务看板拖拽后立即更新 UI，若接口返回 `403`、`500` 等非成功状态，将自动用旧的缓存缓存项覆盖乐观更新数据，卡片自动弹回原处，并弹出 toast 提示。

### 3.2 验证测试计划
* **自动化测试**:
  * 编写 `src/lib/__tests__/task-adapter.test.ts` 进行适配器单元测试。
  * 确认项目所有编译与单元测试用例全绿通过：
    ```bash
    npm run type-check
    npm run test -- --run
    ```
* **手动交互集成测试**:
  * 切换 List/Kanban 视图，验证行高对齐。
  * 触发拖拽卡片和网络异常，确认自动回滚功能正常。
  * 在详情抽屉中执行截图粘贴与 Checklist 勾选，验证提交后端后的持久化存储 and Lightbox 大图预览。
