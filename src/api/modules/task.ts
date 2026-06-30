/**
 * 任务管理 API
 */
import { get, post, put, del } from '../request'
import type {
  Task,
  TaskQueryParams,
  TaskFormData,
  Sprint,
  TaskComment,
  SubTask,
  TaskStats,
  TaskActivity,
  TaskAttachment,
  TaskStatus
} from '@/types/task'
import type { PageResult } from '@/types/global'

const STATUS_TO_BACKEND: Record<string, number> = {
  TODO: 0,
  IN_PROGRESS: 1,
  TESTING: 2,
  DONE: 3,
  CANCELLED: 4,
  BLOCKED: 5,
  CLOSED: 5
}

const PRIORITY_TO_BACKEND: Record<string, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  URGENT: 4
}

function normalizeTaskPayload(data: Partial<TaskFormData>) {
  const payload: Record<string, unknown> = { ...data }

  if (typeof payload.status === 'string') {
    payload.status = STATUS_TO_BACKEND[payload.status] ?? payload.status
  }
  if (typeof payload.priority === 'string') {
    payload.priority = PRIORITY_TO_BACKEND[payload.priority] ?? payload.priority
  }

  if (Array.isArray(payload.tags)) {
    payload.labels = payload.tags
    payload.tags = payload.tags.join(',')
  }

  if (payload.parentId !== undefined) {
    payload.parentTaskId = payload.parentId
    delete payload.parentId
  }

  return payload
}

/**
 * 获取项目任务列表
 */
export function getProjectTasks(projectId: number, params?: TaskQueryParams) {
  return get<PageResult<Task>>(`/api/v1/projects/${projectId}/tasks`, { params })
}

export function getTaskList(params?: TaskQueryParams) {
  return get<PageResult<Task>>('/api/v1/tasks', { params })
}

/**
 * 获取任务详情
 */
export function getTaskDetail(id: number) {
  return get<Task>(`/api/v1/tasks/${id}`)
}

/**
 * 创建任务
 */
export function createTask(projectId: number, data: TaskFormData): Promise<Task>
export function createTask(data: TaskFormData): Promise<Task>
export function createTask(projectIdOrData: number | TaskFormData, data?: TaskFormData) {
  const projectId = typeof projectIdOrData === 'number' ? projectIdOrData : projectIdOrData.projectId
  const payload = normalizeTaskPayload(typeof projectIdOrData === 'number' ? (data || {}) : projectIdOrData)
  return post<Task>(`/api/v1/projects/${projectId}/tasks`, payload)
}

/**
 * 更新任务
 */
export function updateTask(id: number, data: Partial<TaskFormData>) {
  return put<Task>(`/api/v1/tasks/${id}`, normalizeTaskPayload(data))
}

/**
 * 删除任务
 */
export function deleteTask(id: number) {
  return del(`/api/v1/tasks/${id}`)
}

/**
 * 更新任务状态
 * 后端 @RequestParam Integer status(收 int),前端 TaskStatus 是 string,需转换。
 */
export function updateTaskStatus(id: number, status: TaskStatus) {
  const statusCode = STATUS_TO_BACKEND[status] ?? 0
  return put<Task>(`/api/v1/tasks/${id}/status`, null, { params: { status: statusCode } })
}

export function batchDeleteTasks(ids: number[]) {
  return post('/api/v1/tasks/batch-delete', { ids })
}

/**
 * 分配任务
 */
export function assignTask(id: number, assigneeId: number) {
  return put<Task>(`/api/v1/tasks/${id}/assign`, null, { params: { assigneeId } })
}

/**
 * 更新任务进度
 */
export function updateTaskProgress(id: number, progress: number) {
  return put(`/api/v1/tasks/${id}/progress`, null, { params: { progress } })
}

/**
 * 获取迭代列表
 */
export function getSprintList(projectId?: number) {
  return get<Sprint[]>('/api/v1/sprints', { params: { projectId } })
}

/**
 * 创建迭代
 */
export function createSprint(data: {
  name: string
  description?: string
  projectId: number
  startDate: string
  endDate: string
}) {
  return post<Sprint>('/api/v1/sprints', data)
}

/**
 * 更新迭代
 */
export function updateSprint(id: number, data: Partial<Sprint>) {
  return put<Sprint>(`/api/v1/sprints/${id}`, data)
}

/**
 * 删除迭代
 */
export function deleteSprint(id: number) {
  return del(`/api/v1/sprints/${id}`)
}

/**
 * 获取任务评论
 */
export function getTaskComments(id: number) {
  return get<TaskComment[]>(`/api/v1/tasks/${id}/comments`)
}

/**
 * 添加任务评论
 */
export function addTaskComment(id: number, data: { content: string; parentId?: number }) {
  return post<TaskComment>(`/api/v1/tasks/${id}/comments`, data)
}

/**
 * 删除任务评论
 */
export function deleteTaskComment(taskId: number, commentId: number) {
  return del(`/api/v1/tasks/${taskId}/comments/${commentId}`)
}

/**
 * 获取子任务列表
 */
export function getSubTasks(taskId: number) {
  return get<SubTask[]>(`/api/v1/tasks/${taskId}/subtasks`)
}

/**
 * 创建子任务
 */
export function createSubTask(taskId: number, data: { title: string; assigneeId?: number }) {
  return post<SubTask>(`/api/v1/tasks/${taskId}/subtasks`, data)
}

/**
 * 更新子任务
 */
export function updateSubTask(id: number, data: Partial<SubTask>) {
  return put<SubTask>(`/api/v1/subtasks/${id}`, data)
}

/**
 * 删除子任务
 */
export function deleteSubTask(id: number) {
  return del(`/api/v1/subtasks/${id}`)
}

/**
 * 切换子任务完成状态
 */
export function toggleSubTaskComplete(id: number, completed: boolean) {
  return put<SubTask>(`/api/v1/subtasks/${id}/toggle`, { completed })
}

/**
 * 获取任务附件
 */
export function getTaskAttachments(taskId: number) {
  return get<TaskAttachment[]>(`/api/v1/tasks/${taskId}/attachments`)
}

/**
 * 上传任务附件
 */
export function uploadTaskAttachment(taskId: number, formData: FormData) {
  return post<TaskAttachment>(`/api/v1/tasks/${taskId}/attachments`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

/**
 * 删除任务附件
 */
export function deleteTaskAttachment(taskId: number, attachmentId: number) {
  return del(`/api/v1/tasks/${taskId}/attachments/${attachmentId}`)
}

/**
 * 获取任务活动记录
 */
export function getTaskActivities(taskId: number) {
  return get<TaskActivity[]>(`/api/v1/tasks/${taskId}/activities`)
}

/**
 * 获取任务统计
 */
export function getTaskStats(projectId?: number, sprintId?: number) {
  return get<TaskStats>('/api/v1/tasks/stats', { params: { projectId, sprintId } })
}

/**
 * 复制任务
 */
export function copyTask(id: number, data: { projectId?: number; sprintId?: number }) {
  return post<Task>(`/api/v1/tasks/${id}/copy`, data)
}

/**
 * 移动任务到迭代
 */
export function moveTaskToSprint(id: number, sprintId?: number) {
  return put<Task>(`/api/v1/tasks/${id}/move`, { sprintId })
}

/**
 * 获取标签列表
 */
export function getTaskTags(projectId?: number) {
  return get<string[]>('/api/v1/tasks/tags', { params: { projectId } })
}

export const taskApi = {
  getTaskList,
  getProjectTasks,
  getTaskDetail,
  createTask,
  updateTask,
  deleteTask,
  updateTaskStatus,
  batchDeleteTasks,
  assignTask,
  updateTaskProgress,
  getSprintList,
  createSprint,
  updateSprint,
  deleteSprint,
  getTaskComments,
  addTaskComment,
  deleteTaskComment,
  getSubTasks,
  createSubTask,
  updateSubTask,
  deleteSubTask,
  toggleSubTaskComplete,
  getTaskAttachments,
  uploadTaskAttachment,
  deleteTaskAttachment,
  getTaskActivities,
  getTaskStats,
  copyTask,
  moveTaskToSprint,
  getTaskTags
}

export default taskApi
