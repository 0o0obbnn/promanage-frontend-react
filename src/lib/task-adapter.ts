import { TaskPriority } from '@/types/task';
import type { Task, TaskFormData } from '@/types/task';
import { z } from 'zod';
import { taskDtoSchema } from '@/schemas/task';

/** 后端任务 DTO(Zod 已校验后的推断类型)。 */
type TaskDto = z.infer<typeof taskDtoSchema>;

export const STATUS_TO_BACKEND: Record<string, number> = {
  TODO: 0,
  IN_PROGRESS: 1,
  TESTING: 2,
  DONE: 3,
  CANCELLED: 4,
  BLOCKED: 5,
  CLOSED: 6
};

export const PRIORITY_TO_BACKEND: Record<string, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  URGENT: 4
};

/** 发往后端的载荷:松散键值(后端字段名未完全规范化)。 */
type BackendPayload = Record<string, unknown>

export function normalizeTaskPayload(data: Partial<TaskFormData>): BackendPayload {
  const payload: BackendPayload = { ...data }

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

/** 后端任务原始记录(字段名/类型未完全规范化)。 */
export function adaptBackendTask(raw: TaskDto): Task {
  const tags = typeof raw.tags === 'string'
    ? raw.tags.split(',').filter(Boolean)
    : (raw.labels || [])
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description ?? undefined,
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
    dependencies: Array.isArray(raw.dependencies)
      ? raw.dependencies.map((d: TaskDto) => adaptBackendTask(d))
      : undefined,
    createdAt: raw.createdAt || raw.createTime || '',
    updatedAt: raw.updatedAt || raw.updateTime || ''
  };
}
