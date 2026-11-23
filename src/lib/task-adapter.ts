import { TaskPriority, TaskStatus } from '@/types/task';
import type { Task, TaskFormData, TaskUser, TaskComment, SubTask } from '@/types/task';
import { z } from 'zod';
import { taskDtoSchema, subTaskDtoSchema, taskCommentDtoSchema } from '@/schemas/task';

/** 后端任务 DTO(Zod 已校验后的推断类型)。 */
type TaskDto = z.infer<typeof taskDtoSchema>;

const STATUS_DTO_TO_DOMAIN: Record<TaskDto['status'], TaskStatus> = {
  TODO: TaskStatus.TODO,
  IN_PROGRESS: TaskStatus.IN_PROGRESS,
  TESTING: TaskStatus.TESTING,
  DONE: TaskStatus.DONE,
  CANCELLED: TaskStatus.CANCELLED,
  BLOCKED: TaskStatus.BLOCKED,
  CLOSED: TaskStatus.CLOSED
};

const PRIORITY_DTO_TO_DOMAIN: Record<NonNullable<TaskDto['priority']>, TaskPriority> = {
  LOW: TaskPriority.LOW,
  MEDIUM: TaskPriority.MEDIUM,
  HIGH: TaskPriority.HIGH,
  URGENT: TaskPriority.URGENT
};

/** DTO 用户对象 avatar/email 允许 null，域模型不接受 null。 */
function toTaskUser(u: TaskDto['assignee']): TaskUser | undefined {
  return u ? toRequiredTaskUser(u) : undefined;
}

/** 同 toTaskUser，但入参必为非空对象（如 taskCommentDtoSchema.user）→ 返回必填 TaskUser。 */
function toRequiredTaskUser(
  u: { id: number; name: string; avatar?: string | null; email?: string | null }
): TaskUser {
  return { id: u.id, name: u.name, avatar: u.avatar ?? undefined, email: u.email ?? undefined };
}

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
    status: STATUS_DTO_TO_DOMAIN[raw.status] ?? TaskStatus.TODO,
    priority: raw.priority ? PRIORITY_DTO_TO_DOMAIN[raw.priority] ?? TaskPriority.MEDIUM : TaskPriority.MEDIUM,
    assignee: toTaskUser(raw.assignee),
    assigneeId: raw.assigneeId ?? undefined,
    reporter: toTaskUser(raw.reporter),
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

/** 子任务 DTO → 域模型：taskId/assignee 可空，日期字段与 adaptBackendTask 同口径兜底。 */
export function adaptSubTask(raw: z.infer<typeof subTaskDtoSchema>): SubTask {
  return {
    id: raw.id,
    taskId: raw.taskId ?? undefined,
    title: raw.title,
    completed: raw.completed,
    assignee: toTaskUser(raw.assignee),
    createdAt: raw.createdAt || raw.createTime || '',
    updatedAt: raw.updatedAt || raw.updateTime || ''
  };
}

/** 评论 DTO → 域模型：user.avatar/parentId 可空归一化，日期字段同 adaptBackendTask 口径。 */
export function adaptTaskComment(raw: z.infer<typeof taskCommentDtoSchema>): TaskComment {
  return {
    id: raw.id,
    taskId: raw.taskId,
    content: raw.content,
    user: toRequiredTaskUser(raw.user),
    parentId: raw.parentId ?? undefined,
    createdAt: raw.createdAt || raw.createTime || '',
    updatedAt: raw.updatedAt || raw.updateTime || ''
  };
}
