import { TaskStatus, TaskPriority } from '@/types/task';
import type { Task, TaskFormData } from '@/types/task';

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
  0: TaskStatus.TODO,
  1: TaskStatus.IN_PROGRESS,
  2: TaskStatus.TESTING,
  3: TaskStatus.DONE,
  4: TaskStatus.CANCELLED,
  5: TaskStatus.BLOCKED
};

export const PRIORITY_TO_BACKEND: Record<string, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  URGENT: 4
};

export const PRIORITY_FROM_BACKEND: Record<number, TaskPriority> = {
  1: TaskPriority.LOW,
  2: TaskPriority.MEDIUM,
  3: TaskPriority.HIGH,
  4: TaskPriority.URGENT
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
    status: STATUS_FROM_BACKEND[raw.status] || TaskStatus.TODO,
    priority: PRIORITY_FROM_BACKEND[raw.priority] || TaskPriority.MEDIUM,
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
