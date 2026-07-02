# 阶段 1:任务模块契约消债(Track A)+ 操作级权限(Track B)实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 对任务模块(`/tasks`)落地治理设计:Track A 删除"幽灵转换"(后端已纯出 string,前端 adapter 在防不存在的问题);Track B 把操作级权限 `<Can>` 应用到任务写操作。

**Architecture:** 基于铁证后端实测 —— `TaskQueryController.convertToTaskResponse` 用 `TaskStatus.getByCode(int)` 把 DB int 转成枚举,`TaskResponse.status: TaskStatus`(枚举)经 Jackson `@JsonValue` 序列化为 **API 纯出 string**。故前端 `adaptBackendTask` 的 int→string 映射(`STATUS_FROM_BACKEND`/`PRIORITY_FROM_BACKEND`/`asNumber`)是**幽灵债,可安全删除**。但**入参侧后端仍收 int**(`CreateTaskRequest.status: Integer`),故 `normalizeTaskPayload` 的 string→int 必须**保留**。

**Tech Stack:** React 19 + TypeScript(strict)+ Zod + Zustand + react-router-dom 6 + TanStack Query 5

**关联文档:** `docs/superpowers/specs/2026-06-29-contract-first-governance-design.md`(治理设计)、`docs/HONEST-BASELINE-2026-06-29.md`(诚实基线)

**质量红线(每任务必须过):** `npx tsc --noEmit` 0 错误;`npx eslint . --ext ts,tsx --max-warnings 0` 0 错误;`npx vitest run` 全绿。禁 `any`/`as`/`!`(I/O 边界用带理由的 `eslint-disable-next-line`)。

**铁证依据(本计划基于的代码现状,非假设):**
- 后端 `TaskResponse.java`: `private TaskStatus status` / `private Priority priority`(枚举)
- 后端 `TaskQueryController.convertToTaskResponse:352-353`: `.status(TaskStatus.getByCode(task.getStatus()))` —— Integer→枚举转换发生在服务层
- 后端枚举 `TaskStatus`/`Priority`: 有 `@JsonValue private final String apiValue` → API 输出 string
- 后端 `CreateTaskRequest.java`: `private Integer status`(入参仍 int)→ 前端 normalizeTaskPayload 必须保留
- 前端 `task-adapter.ts:19/35`: `STATUS_FROM_BACKEND`/`PRIORITY_FROM_BACKEND`(int→string)是幽灵债
- 前端 `task-adapter.ts:82-83`: `STATUS_FROM_BACKEND[asNumber(raw.status, 0)]` 在防后端不会发的 int

---

## 文件结构(本阶段涉及的文件)

**Track A(契约消债):**
- Modify: `src/schemas/task.ts` —— `taskDtoSchema.status/priority` 从 `z.union([number,string])` 收窄为 `z.string()`(或 enum)
- Modify: `src/lib/task-adapter.ts` —— 删除 `adaptBackendTask` 的 int→string 映射(`STATUS_FROM_BACKEND`/`PRIORITY_FROM_BACKEND`/`asNumber` 调用);**保留** `normalizeTaskPayload`(入参 string→int)和 `STATUS_TO_BACKEND`/`PRIORITY_TO_BACKEND`
- Modify: `src/lib/__tests__/task-adapter.test.ts` —— 更新测试(后端出 string,不再测 int 输入)

**Track B(操作级权限):**
- Modify: `src/pages/project/components/TaskDetailDrawer.tsx` —— 写操作按钮(编辑描述/状态流转/删除子任务)套 `<Can>`
- Modify: `src/pages/task/index.tsx` —— 删除任务操作套 `<Can>`
- Modify: `src/pages/project/components/TaskListView.tsx` / `TaskKanbanView.tsx` —— 列表项删除/状态流转按钮套 `<Can>`(若有)

---

## Task 1: schema 收窄 — taskDtoSchema status/priority 改纯 string

后端已纯出 string,前端 schema 不再需要 `z.union([number, string])` 防御。

**Files:**
- Modify: `src/schemas/task.ts:60-61`(taskDtoSchema 的 status/priority)
- Test: 既有 `src/schemas/__tests__/task.test.ts`

- [ ] **Step 1: 读当前 `src/schemas/task.ts` 的 taskDtoSchema,定位 status/priority 行**

确认当前是:
```ts
status: z.union([z.number(), z.string()]),
priority: z.union([z.number(), z.string()]).nullable().optional(),
```

- [ ] **Step 2: 收窄为 enum(string)**

后端出的是 `TaskStatus`/`Priority` 的 apiValue(与前端 `@/types/task` 的 enum 值一致:TODO/IN_PROGRESS/.../HIGH/MEDIUM/...)。用 `z.enum` 收窄:

```ts
// src/schemas/task.ts —— taskDtoSchema 内
status: z.enum(['TODO', 'IN_PROGRESS', 'TESTING', 'DONE', 'CANCELLED', 'BLOCKED', 'CLOSED']),
priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).nullable().optional(),
```

> 注意:不要直接引用 `@/types/task` 的 `TaskStatus` enum 做 `z.nativeEnum`,因为 TS enum 与 Zod 的交互在该项目历史上有问题;用显式 `z.enum([...])` 字面量最稳。值必须与 `src/types/task.ts` 的 TaskStatus/TaskPriority enum 成员完全一致(逐一核对)。

- [ ] **Step 3: 运行 tsc + 既有 schema 测试**

Run: `npx tsc --noEmit`
Expected: 若 `task-adapter.ts` 的 `adaptBackendTask` 还在用 `asNumber(raw.status)`,会因类型不匹配报错 —— 这是预期的,Task 2 会修。**此 Task 先不修 adapter**,只确认 schema 改对了。

Run: `npx vitest run src/schemas/__tests__/task.test.ts`
Expected: 若测试用例传了 int 给 status,会失败 —— 更新测试用例为传 string。

- [ ] **Step 4: lint**

Run: `npx eslint src/schemas/task.ts --max-warnings 0`
Expected: 0 错误

- [ ] **Step 5: 不单独提交(与 Task 2 一起提交,避免中间态破坏 build)**

---

## Task 2: 删除 adaptBackendTask 的幽灵 int→string 映射

后端纯出 string,`adaptBackendTask` 不再需要 `STATUS_FROM_BACKEND`/`PRIORITY_FROM_BACKEND`/`asNumber`。**保留** `normalizeTaskPayload`(入参侧)+ `STATUS_TO_BACKEND`/`PRIORITY_TO_BACKEND`(normalizeTaskPayload 用)。

**Files:**
- Modify: `src/lib/task-adapter.ts`
- Modify: `src/lib/__tests__/task-adapter.test.ts`

- [ ] **Step 1: 读当前 `src/lib/task-adapter.ts` 全文**

确认:
- `STATUS_FROM_BACKEND`/`PRIORITY_FROM_BACKEND`(int→string,要删)
- `STATUS_TO_BACKEND`/`PRIORITY_TO_BACKEND`(string→int,保留)
- `asNumber`(被 adaptBackendTask 用,删 adaptBackendTask 后若 normalizeTaskPayload 不用则删)
- `adaptBackendTask`(改:不再查映射表,直接用 raw.status/raw.priority)
- `normalizeTaskPayload`(保留)

- [ ] **Step 2: 重写 `adaptBackendTask` —— 直接用 DTO 的 string 字段**

```ts
// src/lib/task-adapter.ts
/** 后端任务 DTO(Zod 已校验后的推断类型)。 */
type TaskDto = z.infer<typeof taskDtoSchema>;

// ... 保留 STATUS_TO_BACKEND / PRIORITY_TO_BACKEND / normalizeTaskPayload ...

export function adaptBackendTask(raw: TaskDto): Task {
  const tags = typeof raw.tags === 'string'
    ? raw.tags.split(',').filter(Boolean)
    : (raw.labels || [])
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description ?? undefined,
    // 后端 TaskResponse 已纯出 string(TaskStatus/Priority 枚举经 @JsonValue),无需映射
    status: raw.status,
    priority: raw.priority ?? TaskPriority.MEDIUM,
    assignee: raw.assignee ?? undefined,
    assigneeId: raw.assigneeId ?? undefined,
    reporter: raw.reporter ?? undefined,
    reporterId: raw.reporterId || 0,
    projectId: raw.projectId,
    projectName: raw.projectName ?? undefined,
    parentId: raw.parentTaskId ?? raw.parentId ?? undefined,
    tags,
    dueDate: raw.dueDate ?? undefined,
    startDate: raw.startDate ?? undefined,
    estimatedHours: raw.estimatedHours ?? undefined,
    actualHours: raw.actualHours ?? undefined,
    progress: typeof raw.progress === 'number' ? raw.progress : 0,
    completed: raw.status === 'DONE',
    subtaskCount: typeof raw.subtaskCount === 'number' ? raw.subtaskCount : 0,
    completedSubtasks: typeof raw.completedSubtasks === 'number' ? raw.completedSubtasks : 0,
    attachmentCount: typeof raw.attachmentCount === 'number' ? raw.attachmentCount : 0,
    commentCount: typeof raw.commentCount === 'number' ? raw.commentCount : 0,
    createdAt: raw.createdAt || raw.createTime || '',
    updatedAt: raw.updatedAt || raw.updateTime || ''
  };
}
```

- 删除 `STATUS_FROM_BACKEND` / `PRIORITY_FROM_BACKEND`(不再被引用)
- 删除 `asNumber`(若 normalizeTaskPayload 不用它 —— 确认后删)
- **保留** `STATUS_TO_BACKEND` / `PRIORITY_TO_BACKEND` / `normalizeTaskPayload`(入参侧后端仍收 int)

> 注意 `completed`: 原代码 `asNumber(raw.status,0)===3` 是测 int 3(DONE);新代码 `raw.status === 'DONE'` 测 string。语义一致(后端 DONE 的 apiValue = 'DONE',code=3)。

- [ ] **Step 3: 更新 `src/lib/__tests__/task-adapter.test.ts`**

当前测试(基线 §八)用 `status: 1`(int)。后端不再发 int,改为 `status: 'IN_PROGRESS'`(string):

```ts
import { describe, it, expect } from 'vitest';
import { adaptBackendTask, normalizeTaskPayload } from '../task-adapter';
import { TaskStatus, TaskPriority } from '@/types/task';
import { taskDtoSchema } from '../schemas/task';

describe('Task Adapter', () => {
  it('should pass through backend string status/priority (backend emits enums)', () => {
    const rawTask = {
      id: 10,
      title: 'Refactor code',
      status: 'IN_PROGRESS',   // 后端纯出 string
      priority: 'HIGH',
      projectId: 202,
      createTime: '2026-06-15T00:00:00Z'
    };
    // 用 schema 校验后(模拟 useTask 的 parse 流程)
    const parsed = taskDtoSchema.parse(rawTask);
    const adapted = adaptBackendTask(parsed);
    expect(adapted.status).toBe(TaskStatus.IN_PROGRESS);
    expect(adapted.priority).toBe(TaskPriority.HIGH);
  });

  it('should normalize payload status to backend integer (input side still int)', () => {
    const formData = {
      title: 'Fix issue',
      status: TaskStatus.DONE,
      priority: TaskPriority.URGENT,
      projectId: 202
    };
    const normalized = normalizeTaskPayload(formData);
    expect(normalized.status).toBe(3);   // DONE → 3
    expect(normalized.priority).toBe(4); // URGENT → 4
  });
});
```

- [ ] **Step 4: 运行测试**

Run: `npx vitest run src/lib/__tests__/task-adapter.test.ts src/schemas/__tests__/task.test.ts`
Expected: PASS

- [ ] **Step 5: 全量 tsc + lint(确认 Task 1+2 一起不破坏)**

Run: `npx tsc --noEmit && npx eslint . --ext ts,tsx --max-warnings 0`
Expected: 0 错误

- [ ] **Step 6: 全量 vitest**

Run: `npx vitest run`
Expected: 全绿(关注 useTask 相关测试)

- [ ] **Step 7: 提交(Task 1+2 合并)**

```bash
cd /Users/liuyibin/project/promanage/promanage-frontend-react
git add src/schemas/task.ts src/lib/task-adapter.ts src/lib/__tests__/task-adapter.test.ts src/schemas/__tests__/task.test.ts
git commit -m "refactor(task): drop ghost int→string adapter (backend TaskResponse emits enums)

Backend TaskQueryController.convertToTaskResponse converts DB int →
TaskStatus/Priority enum → @JsonValue → API emits string. Frontend
adaptBackendTask was defending against int that never arrives.
- schema taskDtoSchema status/priority: z.union([number,string]) → z.enum([...])
- adaptBackendTask: drop STATUS_FROM_BACKEND/asNumber, use raw string
- KEEP normalizeTaskPayload + STATUS_TO_BACKEND (input side still int)"
```

---

## Task 3: 调查 updateTaskStatus 入参 string vs 后端 int 的潜在 bug

`api/modules/task.ts:105` 的 `updateTaskStatus(id, status: TaskStatus)` 把 string 作为 query param 发,但后端 `TaskActionController.updateTaskStatus(@RequestParam Integer status)` 收 int。这是潜在的运行时 bug,需确认。

**Files:**
- Investigate: `src/api/modules/task.ts:105-106`, `src/hooks/useTask.ts`, 后端 controller

- [ ] **Step 1: 读 `src/api/modules/task.ts` 的 updateTaskStatus + 周边**

确认 `updateTaskStatus` 是否有 string→int 转换(基线显示 `:39-40` 有,但那是别的函数)。

- [ ] **Step 2: 读后端 `TaskActionController.updateTaskStatus` 确认入参类型**

已确认:`@RequestParam Integer status`(收 int)。

- [ ] **Step 3: 判断 —— 前端发 string 会怎样?**

如果前端 `updateTaskStatus(id, TaskStatus.DONE)` 发 `?status=DONE`:
- 后端 `Integer status` 反序列化 "DONE" 会抛 `NumberFormatException` → 400 错误
- **这是真实 bug**(除非有 fallback)

- [ ] **Step 4: 修复 —— 前端发 int**

`updateTaskStatus` 应把 string status 转 int 再发。用保留的 `STATUS_TO_BACKEND`:

```ts
// src/api/modules/task.ts
import { STATUS_TO_BACKEND } from '@/lib/task-adapter';  // 或把映射表提到此处
import type { TaskStatus } from '@/types/task';

export function updateTaskStatus(id: number, status: TaskStatus) {
  const statusCode = STATUS_TO_BACKEND[status];
  return put<Task>(`/api/v1/tasks/${id}/status`, null, { params: { status: statusCode } })
}
```

> 若 `STATUS_TO_BACKEND` 在 task-adapter.ts 已 export,直接 import;否则把 status 映射逻辑就近放。注意避免循环依赖。

- [ ] **Step 5: tsc + lint + 测试**

Run: `npx tsc --noEmit && npx eslint src/api/modules/task.ts --max-warnings 0 && npx vitest run`
Expected: 0 错误,测试全绿

- [ ] **Step 6: 提交**

```bash
git add src/api/modules/task.ts
git commit -m "fix(task): send int status code to updateTaskStatus (backend expects Integer)"
```

---

## Task 4: Track B — TaskDetailDrawer 写操作套 `<Can>`

把任务详情抽屉的写操作按钮(编辑描述/状态流转 select/删除子任务)用 `<Can>` 守卫,权限串用 `task:update`/`task:delete`(与 `task:view` 区分;若后端无此粒度,用 `task:update` 统管写)。

**Files:**
- Modify: `src/pages/project/components/TaskDetailDrawer.tsx`

- [ ] **Step 1: 读 TaskDetailDrawer,定位写操作 UI**

定位(基线 §四已查):
- 描述编辑按钮(`:376 setIsEditingDescription`)
- 保存描述(`:384 handleSaveDescription`)
- 状态流转 select(`:423 handleStatusChange`)
- 删除子任务按钮(`:543 handleDeleteSubTask`)

- [ ] **Step 2: 引入 `<Can>`,包裹写操作**

```tsx
// src/pages/project/components/TaskDetailDrawer.tsx —— 顶部 import
import { Can } from '@/components/common/Can'
```

对每个写操作 UI:
- **状态流转 select**: 用 `<Can permission="task:update">{(selectJSX)}</Can>` 包裹;无权时 select 不渲染(或渲染为只读文本)
- **编辑描述按钮 + 保存**: `<Can permission="task:update">` 包裹
- **删除子任务按钮**: `<Can permission="task:delete">` 包裹

```tsx
// 状态 select 示例
<Can permission="task:update" fallback={<span className="...">{STATUS_LABELS[currentTask.status]}</span>}>
  <select value={currentTask.status} onChange={...}>...</select>
</Can>

// 删除子任务按钮示例
<Can permission="task:delete">
  <button onClick={() => handleDeleteSubTask(item.id)}>...</button>
</Can>
```

- [ ] **Step 3: tsc + lint**

Run: `npx tsc --noEmit && npx eslint src/pages/project/components/TaskDetailDrawer.tsx --max-warnings 0`
Expected: 0 错误

- [ ] **Step 4: 提交**

```bash
git add src/pages/project/components/TaskDetailDrawer.tsx
git commit -m "feat(permission): gate task detail write actions with <Can> (task:update/delete)"
```

---

## Task 5: Track B — 任务列表/工作台写操作套 `<Can>`

`src/pages/task/index.tsx` 的删除任务、`TaskListView`/`TaskKanbanView` 的状态流转/删除按钮套 `<Can>`。

**Files:**
- Modify: `src/pages/task/index.tsx`
- Modify: `src/pages/project/components/TaskListView.tsx`(若有删除/状态按钮)
- Modify: `src/pages/project/components/TaskKanbanView.tsx`(若有状态流转)

- [ ] **Step 1: 读这三个文件,定位写操作按钮**

`task/index.tsx`: `handleDeleteTask`(:49)、传给子组件的 `onDeleteTask`/`onUpdateTaskStatus`
`TaskListView`/`TaskKanbanView`: 检查是否有删除/状态流转按钮

- [ ] **Step 2: 对每个写操作 UI 套 `<Can>`**

- 删除任务: `<Can permission="task:delete">`
- 状态流转(看板拖拽/列表 select): `<Can permission="task:update">`

> 看板拖拽(dnd)的权限守卫较复杂(拖拽是交互不是按钮)。若 TaskKanbanView 用 dhtmlx-gantt 或自实现拖拽,可在 `onDrop` handler 内加 `if (!can('task:update', ...)) return` 守卫,或用 `useHasPermission` hook 在组件内取布尔值禁用拖拽。优先用 hook 方式(`const canUpdate = useHasPermission... ` 实际用 `useAuthStore` + `can`)。

- [ ] **Step 3: tsc + lint + 测试**

Run: `npx tsc --noEmit && npx eslint src/pages/task/ src/pages/project/components/TaskListView.tsx src/pages/project/components/TaskKanbanView.tsx --max-warnings 0 && npx vitest run`
Expected: 0 错误,测试全绿

- [ ] **Step 4: 提交**

```bash
git add src/pages/task/index.tsx src/pages/project/components/TaskListView.tsx src/pages/project/components/TaskKanbanView.tsx
git commit -m "feat(permission): gate task list/kanban write actions with <Can>"
```

---

## Task 6: 全量验证 + 更新基线

**Files:**
- Modify: `docs/HONEST-BASELINE-2026-06-29.md`(追加阶段 1 完成记录)

- [ ] **Step 1: 全量三门**

Run: `npx tsc --noEmit` → 0
Run: `npx eslint . --ext ts,tsx --max-warnings 0` → 0
Run: `npx vitest run` → 全绿

- [ ] **Step 2: 逻辑核查(借鉴阶段0教训)**

- 确认 `<Can>` 包裹的是**写操作触发 UI**(按钮/select),不是只挡渲染
- 确认 `adaptBackendTask` 删除 int 映射后,`useTask` 的所有调用路径仍工作(parse → adapt)
- 确认 `normalizeTaskPayload` 仍在 create/update 路径生效

- [ ] **Step 3: 更新基线文档**

在 `docs/HONEST-BASELINE-2026-06-29.md` 末尾追加:

```markdown
---

## 十、阶段 1 完成记录(任务模块)

**Track A(契约消债):**
- [x] schema `taskDtoSchema.status/priority`: `z.union([number,string])` → `z.enum([...])`(后端 TaskResponse 纯出 string)
- [x] `adaptBackendTask`: 删除 `STATUS_FROM_BACKEND`/`PRIORITY_FROM_BACKEND`/`asNumber` 幽灵映射
- [x] 保留 `normalizeTaskPayload`(入参侧后端仍收 int)
- [x] 修复 `updateTaskStatus` 入参 bug(前端发 string,后端收 int)

**Track B(操作级权限):**
- [x] TaskDetailDrawer 写操作(状态流转/编辑描述/删子任务)套 `<Can>`
- [x] 任务列表/看板写操作(删除/状态流转)套 `<Can>`

**质量门禁:** tsc 0 / eslint 0 / vitest 全绿
**下一步:** 阶段 2(项目模块)—— 后端需把 ProjectResponse 的 Integer status/priority 改枚举(C1),前端才能删 project-adapter。
```

- [ ] **Step 4: 提交**

```bash
git add docs/HONEST-BASELINE-2026-06-29.md
git commit -m "docs(baseline): record stage-1 completion (task module contract debt + permissions)"
```

---

## 自检结果(写计划后)

**1. Spec 覆盖:**
- 第四节阶段1 Track A(schema union→string + 删 adapter)= Task 1/2
- 第四节阶段1 Track B(操作级权限应用)= Task 4/5
- Task 3(updateTaskStatus bug)是实测新发现的额外项,不在原 spec,但属于"任务模块契约正确性"范畴,纳入合理。

**2. 占位符扫描:** 无 TBD;代码步骤含完整代码。Task 4/5 的 `<Can>` 包裹给了具体示例 + 权限串。

**3. 类型一致性:** `TaskDto = z.infer<typeof taskDtoSchema>` 在 Task 2 使用;`STATUS_TO_BACKEND` 保留并在 Task 3 复用;`<Can permission="task:update">` 跨 Task 4/5 一致。

**4. 关键非对称性(本计划核心洞察):** 任务模块是**出参纯 string、入参仍 int** 的非对称契约。故 Track A 只删出参侧映射(adaptBackendTask),**保留入参侧映射(normalizeTaskPayload)**。这与 project/document 模块(出参仍 int,需后端先改)不同 —— 任务模块可纯前端安全推进,无需等后端。
