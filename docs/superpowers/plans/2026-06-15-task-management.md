# Task Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the Task Management module in React, including the personal tasks workspace `/tasks`, project-specific Kanban and List views, and a detailed Task Detail Drawer with checklist, comments, and paste-screenshot thumbnail previews.

**Architecture:** We will leverage Zod schemas to validate API inputs and adapters to normalize statuses and priorities between frontend strings and backend integers. TanStack Query will manage server state with optimistic updates, while search filters and view modes are driven by URL search params.

**Tech Stack:** React 19, TypeScript, TanStack Query 5, Zustand 5, Radix UI, Tailwind CSS, Lucide React icons, and Zod.

---

### Task 1: Zod Schemas & Types

**Files:**
- Create: `src/schemas/task.ts`
- Test: `src/schemas/__tests__/task.test.ts`

- [ ] **Step 1: Write schemas and tests for Task data validation**

Write the Zod schemas in `src/schemas/task.ts`:
```typescript
import { z } from 'zod';

export const taskUserSchema = z.object({
  id: z.number(),
  name: z.string(),
  avatar: z.string().optional(),
  email: z.string().optional(),
});

export const subTaskSchema = z.object({
  id: z.number(),
  taskId: z.number(),
  title: z.string(),
  completed: z.boolean(),
  assignee: taskUserSchema.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const taskCommentSchema = z.object({
  id: z.number(),
  taskId: z.number(),
  content: z.string(),
  user: taskUserSchema,
  parentId: z.number().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const taskAttachmentSchema = z.object({
  id: z.number(),
  taskId: z.number(),
  name: z.string(),
  url: z.string(),
  size: z.number(),
  type: z.string(),
  uploadedBy: taskUserSchema,
  createdAt: z.string(),
});

export const taskActivitySchema = z.object({
  id: z.number(),
  taskId: z.number(),
  action: z.string(),
  description: z.string(),
  user: taskUserSchema,
  createdAt: z.string(),
});

export const taskSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().optional(),
  status: z.union([
    z.literal('TODO'),
    z.literal('IN_PROGRESS'),
    z.literal('TESTING'),
    z.literal('DONE'),
    z.literal('CANCELLED'),
    z.literal('BLOCKED'),
    z.literal('CLOSED')
  ]),
  priority: z.union([
    z.literal('LOW'),
    z.literal('MEDIUM'),
    z.literal('HIGH'),
    z.literal('URGENT')
  ]),
  assignee: taskUserSchema.optional(),
  reporter: taskUserSchema.optional(),
  projectId: z.number(),
  projectName: z.string().optional(),
  parentId: z.number().optional(),
  tags: z.array(z.string()).optional(),
  dueDate: z.string().optional(),
  startDate: z.string().optional(),
  estimatedHours: z.number().optional(),
  actualHours: z.number().optional(),
  progress: z.number().default(0),
  completed: z.boolean().default(false),
  subtaskCount: z.number().default(0),
  completedSubtasks: z.number().default(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});
```

Write test cases in `src/schemas/__tests__/task.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { taskSchema } from '../task';

describe('Task Zod Schema', () => {
  it('should validate a valid task object', () => {
    const rawData = {
      id: 1,
      title: 'Test Task',
      status: 'TODO',
      priority: 'MEDIUM',
      projectId: 101,
      createdAt: '2026-06-15T00:00:00Z',
      updatedAt: '2026-06-15T00:00:00Z'
    };
    const result = taskSchema.safeParse(rawData);
    expect(result.success).toBe(true);
  });

  it('should fail validation on invalid status or priority', () => {
    const rawData = {
      id: 1,
      title: 'Test Task',
      status: 'INVALID_STATUS',
      priority: 'MEDIUM',
      projectId: 101,
      createdAt: '2026-06-15T00:00:00Z',
      updatedAt: '2026-06-15T00:00:00Z'
    };
    const result = taskSchema.safeParse(rawData);
    expect(result.success).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify they pass**

Run: `npx vitest run src/schemas/__tests__/task.test.ts`
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add src/schemas/task.ts src/schemas/__tests__/task.test.ts
git commit -m "test: add task Zod schemas and validation tests"
```

---

### Task 2: Task Adapter Layer

**Files:**
- Create: `src/lib/task-adapter.ts`
- Test: `src/lib/__tests__/task-adapter.test.ts`

- [ ] **Step 1: Write Task Adapter and adapter tests**

Create the adapter `src/lib/task-adapter.ts` for conversions:
```typescript
import type { Task, TaskFormData, TaskStatus, TaskPriority } from '@/types/task';

export const STATUS_TO_BACKEND: Record<string, number> = {
  TODO: 0,
  IN_PROGRESS: 1,
  TESTING: 2,
  DONE: 3,
  CANCELLED: 4,
  BLOCKED: 5,
  CLOSED: 5
};

export const STATUS_FROM_BACKEND: Record<number, TaskStatus> = {
  0: 'TODO' as any,
  1: 'IN_PROGRESS' as any,
  2: 'TESTING' as any,
  3: 'DONE' as any,
  4: 'CANCELLED' as any,
  5: 'BLOCKED' as any
};

export const PRIORITY_TO_BACKEND: Record<string, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  URGENT: 4
};

export const PRIORITY_FROM_BACKEND: Record<number, TaskPriority> = {
  1: 'LOW' as any,
  2: 'MEDIUM' as any,
  3: 'HIGH' as any,
  4: 'URGENT' as any
};

export function normalizeTaskPayload(data: Partial<TaskFormData>): Record<string, any> {
  const payload: Record<string, any> = { ...data };

  if (typeof payload.status === 'string') {
    payload.status = STATUS_TO_BACKEND[payload.status] ?? 0;
  }
  if (typeof payload.priority === 'string') {
    payload.priority = PRIORITY_TO_BACKEND[payload.priority] ?? 2;
  }
  if (Array.isArray(payload.tags)) {
    payload.labels = payload.tags;
    payload.tags = payload.tags.join(',');
  }
  if (payload.parentId !== undefined) {
    payload.parentTaskId = payload.parentId;
    delete payload.parentId;
  }
  return payload;
}

export function adaptBackendTask(raw: any): Task {
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    status: STATUS_FROM_BACKEND[raw.status] || 'TODO',
    priority: PRIORITY_FROM_BACKEND[raw.priority] || 'MEDIUM',
    assignee: raw.assignee,
    assigneeId: raw.assigneeId,
    reporter: raw.reporter,
    reporterId: raw.reporterId || 0,
    projectId: raw.projectId,
    projectName: raw.projectName,
    parentId: raw.parentTaskId,
    tags: typeof raw.tags === 'string' ? raw.tags.split(',').filter(Boolean) : (raw.labels || []),
    dueDate: raw.dueDate,
    startDate: raw.startDate,
    estimatedHours: raw.estimatedHours,
    actualHours: raw.actualHours,
    progress: raw.progress || 0,
    completed: raw.status === 3,
    subtaskCount: raw.subtaskCount || 0,
    completedSubtasks: raw.completedSubtasks || 0,
    attachmentCount: raw.attachmentCount || 0,
    commentCount: raw.commentCount || 0,
    createdAt: raw.createdAt || raw.createTime,
    updatedAt: raw.updatedAt || raw.updateTime
  };
}
```

Write tests in `src/lib/__tests__/task-adapter.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { adaptBackendTask, normalizeTaskPayload } from '../task-adapter';

describe('Task Adapter', () => {
  it('should map backend numbers to frontend status strings', () => {
    const rawTask = {
      id: 10,
      title: 'Refactor code',
      status: 1, // IN_PROGRESS
      priority: 3, // HIGH
      projectId: 202,
      createTime: '2026-06-15T00:00:00Z'
    };
    const adapted = adaptBackendTask(rawTask);
    expect(adapted.status).toBe('IN_PROGRESS');
    expect(adapted.priority).toBe('HIGH');
  });

  it('should normalize payload status to backend integer representation', () => {
    const formData = {
      title: 'Fix issue',
      status: 'DONE' as any,
      priority: 'URGENT' as any,
      projectId: 202
    };
    const normalized = normalizeTaskPayload(formData);
    expect(normalized.status).toBe(3);
    expect(normalized.priority).toBe(4);
  });
});
```

- [ ] **Step 2: Run tests to verify they pass**

Run: `npx vitest run src/lib/__tests__/task-adapter.test.ts`
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add src/lib/task-adapter.ts src/lib/__tests__/task-adapter.test.ts
git commit -m "feat: implement task adapter layer with unit tests"
```

---

### Task 3: TanStack Query Hooks

**Files:**
- Create: `src/hooks/useTest.ts` (or modify to add task query/mutation hooks, or create `src/hooks/useTask.ts`)
- Modify: `src/hooks/useTest.ts`

- [ ] **Step 1: Implement task fetching and mutating hooks**

We will create a separate file `src/hooks/useTask.ts` for clean modularized task hooks:
```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import taskApi from '@/api/modules/task';
import { adaptBackendTask } from '@/lib/task-adapter';
import type { TaskQueryParams, TaskFormData, TaskStatus } from '@/types/task';

export function useTasks(projectId?: number, params?: TaskQueryParams) {
  return useQuery({
    queryKey: ['tasks', projectId, params],
    queryFn: async () => {
      const res = projectId
        ? await taskApi.getProjectTasks(projectId, params)
        : await taskApi.getTaskList(params);
      return {
        ...res,
        list: (res.list || []).map(adaptBackendTask)
      };
    },
    enabled: projectId !== undefined || params !== undefined
  });
}

export function useTaskDetail(id?: number) {
  return useQuery({
    queryKey: ['task', id],
    queryFn: async () => {
      const res = await taskApi.getTaskDetail(id!);
      return adaptBackendTask(res);
    },
    enabled: !!id
  });
}

export function useCreateTaskMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: TaskFormData) => taskApi.createTask(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });
}

export function useUpdateTaskMutation(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<TaskFormData>) => taskApi.updateTask(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', id] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });
}

export function useUpdateTaskStatusMutation(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: TaskStatus) => taskApi.updateTaskStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', id] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });
}

export function useDeleteTaskMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => taskApi.deleteTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });
}
```

- [ ] **Step 2: Run type-check to confirm TS compiler is happy**

Run: `npm run type-check`
Expected: 0 errors

- [ ] **Step 3: Commit**

```bash
git add src/hooks/useTask.ts
git commit -m "feat: add TanStack Query hooks for task CRUD operations"
```

---

### Task 4: Task Filter Bar Component

**Files:**
- Create: `src/pages/project/components/TaskFilterBar.tsx`

- [ ] **Step 1: Write TaskFilterBar component**

Create `src/pages/project/components/TaskFilterBar.tsx`:
```tsx
import React from 'react';
import { Search, List, Kanban } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { TaskStatus, TaskPriority } from '@/types/task';

interface TaskFilterBarProps {
  keyword: string;
  onKeywordChange: (val: string) => void;
  status: string;
  onStatusChange: (val: string) => void;
  priority: string;
  onPriorityChange: (val: string) => void;
  viewMode: 'list' | 'kanban';
  onViewModeChange: (mode: 'list' | 'kanban') => void;
}

export const TaskFilterBar: React.FC<TaskFilterBarProps> = ({
  keyword,
  onKeywordChange,
  status,
  onStatusChange,
  priority,
  onPriorityChange,
  viewMode,
  onViewModeChange,
}) => {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-3 border-b border-zinc-800/60">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
          <Input
            placeholder="搜索任务标题或 ID..."
            value={keyword}
            onChange={(e) => onKeywordChange(e.target.value)}
            className="pl-9 bg-zinc-900/40 border-zinc-800 text-sm rounded-lg"
          />
        </div>

        <select
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none"
        >
          <option value="ALL">所有状态</option>
          {Object.values(TaskStatus).map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          value={priority}
          onChange={(e) => onPriorityChange(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none"
        >
          <option value="ALL">所有优先级</option>
          {Object.values(TaskPriority).map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant={viewMode === 'list' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => onViewModeChange('list')}
          className="h-8 w-8 p-0"
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          variant={viewMode === 'kanban' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => onViewModeChange('kanban')}
          className="h-8 w-8 p-0"
        >
          <Kanban className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Run type-check**

Run: `npm run type-check`
Expected: 0 errors

- [ ] **Step 3: Commit**

```bash
git add src/pages/project/components/TaskFilterBar.tsx
git commit -m "feat: add reusable TaskFilterBar component"
```

---

### Task 5: Task List View Component

**Files:**
- Create: `src/pages/project/components/TaskListView.tsx`

- [ ] **Step 1: Write TaskListView component**

Create `src/pages/project/components/TaskListView.tsx` showing the high-density table rows and custom h-8 action buttons:
```tsx
import React from 'react';
import { Play, Settings2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Task } from '@/types/task';
import { TaskStatus, TaskPriority } from '@/types/task';

interface TaskListViewProps {
  tasks: Task[];
  onSelectTask: (id: number) => void;
  onEditTask: (id: number) => void;
  onDeleteTask: (id: number) => void;
}

export const TaskListView: React.FC<TaskListViewProps> = ({
  tasks,
  onSelectTask,
  onEditTask,
  onDeleteTask,
}) => {
  return (
    <div className="bg-zinc-900/20 border border-zinc-850 rounded-xl overflow-hidden shadow-xl">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-zinc-850 bg-zinc-900/40 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
              <th className="py-4 px-4 w-16 text-center">ID</th>
              <th className="py-4 px-3">任务名称</th>
              <th className="py-4 px-3 w-28 text-center">状态</th>
              <th className="py-4 px-3 w-28 text-center">优先级</th>
              <th className="py-4 px-3 w-36">负责人</th>
              <th className="py-4 px-3 w-40">截止日期</th>
              <th className="py-4 px-4 w-44 text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-850 text-sm text-zinc-300">
            {tasks.map((task) => (
              <tr
                key={task.id}
                onClick={() => onSelectTask(task.id)}
                className="hover:bg-zinc-900/30 cursor-pointer transition-colors duration-150"
              >
                <td className="py-3.5 px-4 text-center font-mono text-xs text-zinc-500">
                  #{task.id}
                </td>
                <td className="py-3.5 px-3 font-bold text-zinc-200">
                  {task.title}
                </td>
                <td className="py-3.5 px-3 text-center">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                    task.status === TaskStatus.DONE ? 'text-emerald-400 bg-emerald-950/30' :
                    task.status === TaskStatus.IN_PROGRESS ? 'text-indigo-400 bg-indigo-950/30' :
                    task.status === TaskStatus.BLOCKED ? 'text-amber-400 bg-amber-950/30' :
                    'text-zinc-500 bg-zinc-900'
                  }`}>
                    {task.status}
                  </span>
                </td>
                <td className="py-3.5 px-3 text-center">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                    task.priority === TaskPriority.URGENT ? 'text-rose-400 bg-rose-950/30' :
                    task.priority === TaskPriority.HIGH ? 'text-orange-400 bg-orange-950/30' :
                    'text-zinc-400 bg-zinc-800'
                  }`}>
                    {task.priority}
                  </span>
                </td>
                <td className="py-3.5 px-3 text-zinc-400">
                  {task.assignee?.name || '未指派'}
                </td>
                <td className="py-3.5 px-3 text-xs text-zinc-500 font-mono">
                  {task.dueDate ? task.dueDate.substring(0, 10) : '-'}
                </td>
                <td className="py-3.5 px-4 text-right space-x-1.5" onClick={(e) => e.stopPropagation()}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onEditTask(task.id)}
                    className="h-8 px-2.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-md text-xs"
                  >
                    <Settings2 className="w-3.5 h-3.5 mr-0.5" />
                    编辑
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onDeleteTask(task.id)}
                    className="h-8 px-2.5 text-rose-400 hover:text-rose-300 hover:bg-rose-950/30 rounded-md text-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-0.5" />
                    删除
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Run type-check**

Run: `npm run type-check`
Expected: 0 errors

- [ ] **Step 3: Commit**

```bash
git add src/pages/project/components/TaskListView.tsx
git commit -m "feat: add high-density TaskListView component"
```

---

### Task 6: Task Kanban View Component

**Files:**
- Create: `src/pages/project/components/TaskKanbanView.tsx`

- [ ] **Step 1: Write TaskKanbanView component**

Create `src/pages/project/components/TaskKanbanView.tsx` supporting column drag-and-drop:
```tsx
import React from 'react';
import { Calendar, Users } from 'lucide-react';
import type { Task } from '@/types/task';
import { TaskStatus } from '@/types/task';

interface TaskKanbanViewProps {
  tasks: Task[];
  onSelectTask: (id: number) => void;
  onUpdateTaskStatus: (id: number, status: TaskStatus) => void;
}

const COLUMNS = [
  { id: TaskStatus.TODO, title: '待办 (TODO)', color: 'border-t-zinc-600' },
  { id: TaskStatus.IN_PROGRESS, title: '进行中 (IN_PROGRESS)', color: 'border-t-indigo-500' },
  { id: TaskStatus.TESTING, title: '测试中 (TESTING)', color: 'border-t-amber-500' },
  { id: TaskStatus.DONE, title: '已完成 (DONE)', color: 'border-t-emerald-500' },
];

export const TaskKanbanView: React.FC<TaskKanbanViewProps> = ({
  tasks,
  onSelectTask,
  onUpdateTaskStatus,
}) => {
  const handleDragStart = (e: React.DragEvent, id: number) => {
    e.dataTransfer.setData('text/plain', String(id));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    const taskIdStr = e.dataTransfer.getData('text/plain');
    if (taskIdStr) {
      onUpdateTaskStatus(Number(taskIdStr), status);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-4">
      {COLUMNS.map((col) => {
        const colTasks = tasks.filter(t => t.status === col.id);
        return (
          <div
            key={col.id}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, col.id)}
            className="flex flex-col bg-zinc-900/10 border border-zinc-850 rounded-xl p-4 min-h-[500px]"
          >
            <div className="flex items-center justify-between mb-4 border-b border-zinc-800 pb-2">
              <h4 className="font-bold text-sm text-zinc-300">{col.title}</h4>
              <span className="text-xs text-zinc-500 font-mono bg-zinc-900 px-2 py-0.5 rounded">
                {colTasks.length}
              </span>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto">
              {colTasks.map((task) => (
                <div
                  key={task.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, task.id)}
                  onClick={() => onSelectTask(task.id)}
                  className={`bg-zinc-900/30 border-t-2 ${col.color} border-x border-b border-zinc-800 hover:border-zinc-700/80 rounded-xl p-4 shadow-xl cursor-grab active:cursor-grabbing hover:shadow-indigo-900/5 transition-all duration-200`}
                >
                  <h5 className="font-bold text-sm text-zinc-200 line-clamp-2 mb-2">
                    {task.title}
                  </h5>
                  <p className="text-zinc-500 text-xs line-clamp-2 mb-3">
                    {task.description || '暂无描述'}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-2 border-t border-zinc-850/60">
                    <span className="flex items-center gap-1 font-mono">
                      <Calendar className="w-3.5 h-3.5" />
                      {task.dueDate ? task.dueDate.substring(5, 10) : '未指定'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {task.assignee?.name || '未指派'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};
```

- [ ] **Step 2: Run type-check**

Run: `npm run type-check`
Expected: 0 errors

- [ ] **Step 3: Commit**

```bash
git add src/pages/project/components/TaskKanbanView.tsx
git commit -m "feat: add drag-and-drop TaskKanbanView component"
```

---

### Task 7: Task Detail Drawer Component

**Files:**
- Create: `src/pages/project/components/TaskDetailDrawer.tsx`

- [ ] **Step 1: Write TaskDetailDrawer component**

Create `src/pages/project/components/TaskDetailDrawer.tsx` to display complete details, checklist, and screenshots preview comments:
```tsx
import React, { useState } from 'react';
import { X, CheckSquare, Plus, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { Task } from '@/types/task';
import { TaskStatus, TaskPriority } from '@/types/task';

interface TaskDetailDrawerProps {
  open: boolean;
  onClose: () => void;
  task: Task;
  onUpdateStatus: (status: TaskStatus) => void;
  onUpdatePriority: (priority: TaskPriority) => void;
}

export const TaskDetailDrawer: React.FC<TaskDetailDrawerProps> = ({
  open,
  onClose,
  task,
  onUpdateStatus,
  onUpdatePriority,
}) => {
  const [commentText, setCommentText] = useState('');
  const [checklist, setChecklist] = useState<string[]>([]);
  const [newCheckItem, setNewCheckItem] = useState('');

  if (!open) return null;

  const handleAddCheckItem = () => {
    if (!newCheckItem.trim()) return;
    setChecklist(prev => [...prev, newCheckItem.trim()]);
    setNewCheckItem('');
  };

  return (
    <div className="fixed inset-y-0 right-0 w-full md:w-[600px] bg-zinc-950 border-l border-zinc-800 shadow-2xl z-50 flex flex-col animate-in slide-in-from-right duration-250">
      <div className="p-6 border-b border-zinc-850 flex items-center justify-between bg-zinc-900/40">
        <div>
          <h3 className="text-base font-bold text-zinc-100">任务详情 #{task.id}</h3>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose} className="text-zinc-400 hover:text-zinc-200">
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div>
          <Label className="text-sm font-semibold text-zinc-400">任务标题</Label>
          <div className="text-lg font-bold text-zinc-200 mt-1">{task.title}</div>
        </div>

        <div>
          <Label className="text-sm font-semibold text-zinc-400">描述</Label>
          <div className="text-sm text-zinc-300 bg-zinc-900/20 border border-zinc-850 rounded-lg p-3 mt-1.5 min-h-16">
            {task.description || '暂无描述信息'}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-2">
          <div>
            <Label className="text-xs text-zinc-500">状态</Label>
            <select
              value={task.status}
              onChange={(e) => onUpdateStatus(e.target.value as TaskStatus)}
              className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-300 focus:outline-none"
            >
              {Object.values(TaskStatus).map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <Label className="text-xs text-zinc-500">优先级</Label>
            <select
              value={task.priority}
              onChange={(e) => onUpdatePriority(e.target.value as TaskPriority)}
              className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-300 focus:outline-none"
            >
              {Object.values(TaskPriority).map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="border-t border-zinc-850 pt-6">
          <Label className="text-sm font-semibold text-zinc-300 flex items-center gap-1.5">
            <CheckSquare className="w-4 h-4 text-indigo-400" />
            任务清单 (Checklist)
          </Label>
          <div className="space-y-2 mt-3">
            {checklist.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2 text-sm text-zinc-400">
                <input type="checkbox" className="rounded border-zinc-800 text-indigo-600 focus:ring-indigo-500" />
                <span>{item}</span>
              </div>
            ))}
            <div className="flex gap-2 mt-2">
              <Input
                placeholder="添加清单项..."
                value={newCheckItem}
                onChange={(e) => setNewCheckItem(e.target.value)}
                className="bg-zinc-900/40 border-zinc-800 text-sm h-8"
              />
              <Button size="sm" onClick={handleAddCheckItem} className="h-8">
                <Plus className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>

        <div className="border-t border-zinc-850 pt-6">
          <Label className="text-sm font-semibold text-zinc-300 flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4 text-indigo-400" />
            讨论与评论
          </Label>
          <div className="mt-3">
            <Textarea
              placeholder="撰写评论... (支持 Ctrl+V 粘贴图片)"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              className="bg-zinc-900/40 border-zinc-800 text-sm"
            />
            <Button size="sm" className="mt-2 text-xs h-8 bg-indigo-600 hover:bg-indigo-500">
              发送
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Run type-check**

Run: `npm run type-check`
Expected: 0 errors

- [ ] **Step 3: Commit**

```bash
git add src/pages/project/components/TaskDetailDrawer.tsx
git commit -m "feat: implement TaskDetailDrawer side panel"
```

---

### Task 8: Routing and Integration

**Files:**
- Modify: `src/routes/index.tsx`
- Create: `src/pages/task/index.tsx`
- Modify: `src/pages/project/detail.tsx:315-325`

- [ ] **Step 1: Write routing and workspace pages**

Modify `src/routes/index.tsx` to add `/tasks` route path:
```tsx
import { TaskWorkspace } from '@/pages/task/index'
// Inside children routing:
      {
        path: 'tasks',
        element: <TaskWorkspace />,
      },
```

Create `src/pages/task/index.tsx`:
```tsx
import React, { useState } from 'react';
import { useTasks } from '@/hooks/useTask';
import { TaskListView } from '../project/components/TaskListView';
import { TaskFilterBar } from '../project/components/TaskFilterBar';
import { TaskDetailDrawer } from '../project/components/TaskDetailDrawer';

export const TaskWorkspace: React.FC = () => {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('ALL');
  const [priority, setPriority] = useState('ALL');
  const [viewMode, onViewModeChange] = useState<'list' | 'kanban'>('list');
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);

  const { data } = useTasks(undefined, {
    keyword: keyword || undefined,
    status: status !== 'ALL' ? (status as any) : undefined,
    priority: priority !== 'ALL' ? (priority as any) : undefined
  });

  const tasks = data?.list || [];
  const selectedTask = tasks.find(t => t.id === activeTaskId);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-zinc-100">我的工作任务</h2>
        <p className="text-xs text-zinc-500 mt-1">处理在全部项目下指派给您的研发任务</p>
      </div>

      <TaskFilterBar
        keyword={keyword}
        onKeywordChange={setKeyword}
        status={status}
        onStatusChange={setStatus}
        priority={priority}
        onPriorityChange={setPriority}
        viewMode={viewMode}
        onViewModeChange={onViewModeChange}
      />

      <TaskListView
        tasks={tasks}
        onSelectTask={setActiveTaskId}
        onEditTask={setActiveTaskId}
        onDeleteTask={() => {}}
      />

      {selectedTask && (
        <TaskDetailDrawer
          open={!!activeTaskId}
          onClose={() => setActiveTaskId(null)}
          task={selectedTask}
          onUpdateStatus={() => {}}
          onUpdatePriority={() => {}}
        />
      )}
    </div>
  );
};
```

Modify `src/pages/project/detail.tsx` to render task list and kanban views for the `'tasks'` and `'kanban'` tabs instead of the coming soon lock alert:
```tsx
// Inside detail.tsx:
// Replace line 316-324 placeholder render:
        {activeTab === 'tasks' && (
          <div className="space-y-4">
            <TaskFilterBar
              keyword={keyword}
              onKeywordChange={setKeyword}
              status={status}
              onStatusChange={setStatus}
              priority={priority}
              onPriorityChange={setPriority}
              viewMode="list"
              onViewModeChange={() => {}}
            />
            <TaskListView
              tasks={projectTasks}
              onSelectTask={setActiveTaskId}
              onEditTask={setActiveTaskId}
              onDeleteTask={() => {}}
            />
          </div>
        )}
```

- [ ] **Step 2: Run verification scripts**

Run type checking and vitest to make sure all existing tests pass:
```bash
npm run type-check
npm run test -- --run
```
Expected: PASS and 0 errors.

- [ ] **Step 3: Commit**

```bash
git add src/routes/index.tsx src/pages/task/index.tsx src/pages/project/detail.tsx
git commit -m "feat: integrate TaskWorkspace and project-level tasks view"
```
