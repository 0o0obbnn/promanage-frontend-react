/**
 * 任务工时追踪 API
 * 契约：docs/current/03-shared-contract/openapi.yaml — /api/v1/time-tracking/*
 */
import { get, post, put, del } from '../request'

export interface TaskTimeLog {
  id: number
  taskId: number
  taskName?: string
  userId: number
  username?: string
  userRealName?: string
  estimatedHours?: number
  actualHours?: number
  /** 工作日期 YYYY-MM-DD */
  workDate?: string
  workDescription?: string
  /** 0-未开始 1-进行中 2-已完成 3-已暂停 */
  status: number
  startTime?: string
  endTime?: string
  createTime?: string
  updateTime?: string
}

export interface CreateTimeLogParams {
  taskId: number
  estimatedHours?: number
  /** 工作日期 YYYY-MM-DD */
  workDate?: string
  workDescription?: string
}

export interface UpdateTimeLogParams {
  estimatedHours?: number
  workDate?: string
  workDescription?: string
}

const BASE = '/api/v1/time-tracking'

export const timeTrackingApi = {
  listByTask(taskId: number): Promise<TaskTimeLog[]> {
    return get<TaskTimeLog[]>(`${BASE}/task/${taskId}`)
  },
  totalHoursByTask(taskId: number): Promise<number> {
    return get<number>(`${BASE}/total-hours/task/${taskId}`)
  },
  /** 手动登记一条工时 */
  create(params: CreateTimeLogParams): Promise<TaskTimeLog> {
    return post<TaskTimeLog>(BASE, params)
  },
  update(id: number, params: UpdateTimeLogParams): Promise<TaskTimeLog> {
    return put<TaskTimeLog>(`${BASE}/${id}`, params)
  },
  remove(id: number): Promise<void> {
    return del<void>(`${BASE}/${id}`)
  },
  /** 开始计时，返回记录 ID */
  start(taskId: number, workDescription?: string): Promise<number> {
    const q = workDescription ? `&workDescription=${encodeURIComponent(workDescription)}` : ''
    return post<number>(`${BASE}/start?taskId=${taskId}${q}`)
  },
  end(id: number): Promise<void> {
    return post<void>(`${BASE}/end/${id}`)
  },
  pause(id: number): Promise<void> {
    return post<void>(`${BASE}/pause/${id}`)
  },
  resume(id: number): Promise<void> {
    return post<void>(`${BASE}/resume/${id}`)
  },
}
