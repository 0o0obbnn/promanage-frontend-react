/**
 * 任务管理类型定义
 */

/**
 * 任务状态枚举
 */
export enum TaskStatus {
  /** 待办 */
  TODO = 'TODO',
  /** 进行中 */
  IN_PROGRESS = 'IN_PROGRESS',
  /** 测试中 */
  TESTING = 'TESTING',
  /** 已完成 */
  DONE = 'DONE',
  /** 已取消 */
  CANCELLED = 'CANCELLED',
  /** 已阻塞 */
  BLOCKED = 'BLOCKED',
  /** 已关闭 */
  CLOSED = 'CLOSED'
}

/**
 * 任务优先级枚举
 */
export enum TaskPriority {
  /** 低 */
  LOW = 'LOW',
  /** 中 */
  MEDIUM = 'MEDIUM',
  /** 高 */
  HIGH = 'HIGH',
  /** 紧急 */
  URGENT = 'URGENT'
}

/**
 * 用户信息（简化版）
 */
export interface TaskUser {
  id: number
  name: string
  avatar?: string
  email?: string
}

/**
 * 子任务接口
 */
export interface SubTask {
  id: number
  // 后端子任务以 TaskResponse 形式返回，taskId 可空缺失（见 api-types.ts:5770 subtasks）
  taskId?: number
  title: string
  completed: boolean
  assignee?: TaskUser
  createdAt: string
  updatedAt: string
}

/**
 * 任务评论接口
 */
export interface TaskComment {
  id: number
  taskId: number
  content: string
  user: TaskUser
  parentId?: number
  replies?: TaskComment[]
  createdAt: string
  updatedAt: string
}

/**
 * 任务附件接口
 */
export interface TaskAttachment {
  id: number
  taskId: number
  name: string
  url: string
  size: number
  type: string
  uploadedBy: TaskUser
  createdAt: string
}

/**
 * 任务活动记录
 */
export interface TaskActivity {
  id: number
  taskId: number
  action: string
  description: string
  user: TaskUser
  metadata?: Record<string, unknown>
  createdAt: string
}

/**
 * 任务接口
 */
export interface Task {
  id: number
  title: string
  description?: string
  status: TaskStatus
  priority: TaskPriority
  assignee?: TaskUser
  assigneeName?: string
  assigneeId?: number
  reporter?: TaskUser
  reporterId: number
  participants?: TaskUser[]
  projectId: number
  projectName?: string
  sprintId?: number
  sprintName?: string
  parentId?: number
  tags?: string[]
  dueDate?: string
  startDate?: string
  estimatedHours?: number
  actualHours?: number
  progress: number
  progressPercentage?: number
  completed: boolean
  subtasks?: SubTask[]
  subtaskCount: number
  completedSubtasks: number
  attachments?: TaskAttachment[]
  attachmentCount: number
  comments?: TaskComment[]
  commentCount: number
  activities?: TaskActivity[]
  dependencies?: Task[]
  createTime?: string
  /** @deprecated 用 createTime（对齐后端契约）；保留兼容旧消费方 */
  createdAt: string
  updateTime?: string
  /** @deprecated 用 updateTime（对齐后端契约）；保留兼容旧消费方 */
  updatedAt: string
}

/**
 * 迭代接口
 */
export interface Sprint {
  id: number
  name: string
  description?: string
  projectId: number
  status: 'planning' | 'active' | 'completed'
  startDate: string
  endDate: string
  taskCount: number
  completedTaskCount: number
  progress: number
  createdAt: string
  updatedAt: string
}

/**
 * 任务查询参数
 */
export interface TaskQueryParams {
  page?: number
  pageSize?: number
  keyword?: string
  projectId?: number
  sprintId?: number
  status?: TaskStatus
  priority?: TaskPriority
  assigneeId?: number
  /** 多选负责人 ID，替代单一 assigneeId 用于筛选 */
  assigneeIds?: number[]
  /** 多选优先级，替代单一 priority 用于筛选 */
  priorities?: TaskPriority[]
  reporterId?: number
  tags?: string[]
  dueDate?: string
  startDate?: string
  endDate?: string
  sort?: string
  order?: 'asc' | 'desc'
}

/**
 * 任务统计信息
 */
export interface TaskStats {
  total: number
  completed: number
  inProgress: number
  testing: number
  todo: number
  completionRate: number
  overdue: number
  todayDue: number
}

/**
 * 任务创建/更新参数
 */
export interface TaskFormData {
  title: string
  description?: string
  status: TaskStatus
  priority: TaskPriority
  assigneeId?: number
  projectId: number
  sprintId?: number
  parentId?: number
  tags?: string[]
  dueDate?: string
  startDate?: string
  estimatedHours?: number
}
