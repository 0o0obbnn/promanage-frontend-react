import { describe, it, expect, vi, beforeEach } from 'vitest'
import { get, post, put, del } from '@/api/request'
import { taskApi } from '../task'
import { TaskStatus, TaskPriority } from '@/types/task'

vi.mock('@/api/request', () => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  del: vi.fn(),
  default: vi.fn()
}))

describe('taskApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists project tasks with query params passthrough', async () => {
    const mockList = { list: [], total: 0, page: 1, pageSize: 20, totalPages: 0 }
    vi.mocked(get).mockResolvedValueOnce(mockList)

    const result = await taskApi.getProjectTasks(1, { page: 2, pageSize: 10 })
    expect(get).toHaveBeenCalledWith('/api/v1/projects/1/tasks', { params: { page: 2, pageSize: 10 } })
    expect(result).toEqual(mockList)
  })

  it('fetches task detail by id', async () => {
    const mockTask = { id: 7, title: 'Fix login' }
    vi.mocked(get).mockResolvedValueOnce(mockTask)

    const result = await taskApi.getTaskDetail(7)
    expect(get).toHaveBeenCalledWith('/api/v1/tasks/7')
    expect(result).toEqual(mockTask)
  })

  it('creates task under project with normalized payload', async () => {
    vi.mocked(post).mockResolvedValueOnce({ id: 1 })

    await taskApi.createTask(3, {
      title: '新任务',
      projectId: 3,
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.HIGH,
      tags: ['frontend', 'urgent'],
      parentId: 42
    })
    expect(post).toHaveBeenCalledWith('/api/v1/projects/3/tasks', {
      title: '新任务',
      projectId: 3,
      status: 1,
      priority: 3,
      labels: ['frontend', 'urgent'],
      tags: 'frontend,urgent',
      parentTaskId: 42
    })
  })

  it('creates task from data-only overload using payload projectId', async () => {
    vi.mocked(post).mockResolvedValueOnce({ id: 2 })

    await taskApi.createTask({ title: 'T', projectId: 9, status: TaskStatus.TODO, priority: TaskPriority.MEDIUM })
    expect(post).toHaveBeenCalledWith('/api/v1/projects/9/tasks', {
      title: 'T',
      projectId: 9,
      status: 0,
      priority: 2
    })
  })

  it('updates task with status converted to backend code', async () => {
    vi.mocked(put).mockResolvedValueOnce({ id: 5 })

    await taskApi.updateTask(5, { status: TaskStatus.DONE, priority: TaskPriority.LOW })
    expect(put).toHaveBeenCalledWith('/api/v1/tasks/5', { status: 3, priority: 1 })
  })

  it('deletes task by id', async () => {
    vi.mocked(del).mockResolvedValueOnce(undefined)
    await taskApi.deleteTask(6)
    expect(del).toHaveBeenCalledWith('/api/v1/tasks/6')
  })

  it('maps known status code into query param', async () => {
    vi.mocked(put).mockResolvedValueOnce({ id: 1 })

    await taskApi.updateTaskStatus(1, TaskStatus.BLOCKED)
    expect(put).toHaveBeenCalledWith('/api/v1/tasks/1/status', null, { params: { status: 5 } })
  })

  it('falls back to status 0 for unknown status', async () => {
    vi.mocked(put).mockResolvedValueOnce({ id: 1 })

    // 负向用例：故意传入契约外的状态值，验证回落逻辑
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    const unknownStatus: TaskStatus = 'WEIRD' as unknown as TaskStatus
    await taskApi.updateTaskStatus(1, unknownStatus)
    expect(put).toHaveBeenCalledWith('/api/v1/tasks/1/status', null, { params: { status: 0 } })
  })

  it('batch deletes tasks with id list', async () => {
    vi.mocked(post).mockResolvedValueOnce(undefined)

    await taskApi.batchDeleteTasks([1, 2, 3])
    expect(post).toHaveBeenCalledWith('/api/v1/tasks/batch-delete', { ids: [1, 2, 3] })
  })

  it('assigns task via assigneeId query param', async () => {
    vi.mocked(put).mockResolvedValueOnce({ id: 4 })

    await taskApi.assignTask(4, 8)
    expect(put).toHaveBeenCalledWith('/api/v1/tasks/4/assign', null, { params: { assigneeId: 8 } })
  })

  it('updates progress via query param', async () => {
    vi.mocked(put).mockResolvedValueOnce({ id: 4 })

    await taskApi.updateTaskProgress(4, 75)
    expect(put).toHaveBeenCalledWith('/api/v1/tasks/4/progress', null, { params: { progress: 75 } })
  })

  it('fetches task stats scoped by project and sprint', async () => {
    vi.mocked(get).mockResolvedValueOnce({ total: 10, done: 4 })

    const result = await taskApi.getTaskStats(1, 2)
    expect(get).toHaveBeenCalledWith('/api/v1/tasks/stats', { params: { projectId: 1, sprintId: 2 } })
    expect(result).toEqual({ total: 10, done: 4 })
  })

  it('toggles subtask completion in request body', async () => {
    vi.mocked(put).mockResolvedValueOnce({ id: 11, completed: true })

    await taskApi.toggleSubTaskComplete(11, true)
    expect(put).toHaveBeenCalledWith('/api/v1/subtasks/11/toggle', { completed: true })
  })

  it('adds task comment with content payload', async () => {
    vi.mocked(post).mockResolvedValueOnce({ id: 3, content: 'LGTM' })

    await taskApi.addTaskComment(7, { content: 'LGTM', parentId: 2 })
    expect(post).toHaveBeenCalledWith('/api/v1/tasks/7/comments', { content: 'LGTM', parentId: 2 })
  })

  it('uploads task attachment as multipart form', async () => {
    const formData = new FormData()
    formData.append('file', new Blob(['x'], { type: 'text/plain' }), 'a.txt')
    vi.mocked(post).mockResolvedValueOnce({ id: 1 })

    await taskApi.uploadTaskAttachment(7, formData)
    expect(post).toHaveBeenCalledWith('/api/v1/tasks/7/attachments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  })

  it('copies task to target project and sprint', async () => {
    vi.mocked(post).mockResolvedValueOnce({ id: 9 })

    await taskApi.copyTask(5, { projectId: 2, sprintId: 3 })
    expect(post).toHaveBeenCalledWith('/api/v1/tasks/5/copy', { projectId: 2, sprintId: 3 })
  })

  it('moves task to sprint in request body', async () => {
    vi.mocked(put).mockResolvedValueOnce({ id: 5 })

    await taskApi.moveTaskToSprint(5, 12)
    expect(put).toHaveBeenCalledWith('/api/v1/tasks/5/move', { sprintId: 12 })
  })
})
