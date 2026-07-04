import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { TaskKanbanView } from '../TaskKanbanView'
import { TaskStatus, TaskPriority } from '@/types/task'
import type { Task } from '@/types/task'
import { useAuthStore } from '@/stores/useAuthStore'

/** Minimal valid Task fixture. */
function taskFixture(overrides: Partial<Task> = {}): Task {
  return {
    id: 1,
    title: '键盘可达性验证任务',
    status: TaskStatus.TODO,
    priority: TaskPriority.MEDIUM,
    reporterId: 1,
    projectId: 1,
    progress: 0,
    completed: false,
    subtaskCount: 0,
    completedSubtasks: 0,
    attachmentCount: 0,
    commentCount: 0,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides
  }
}

describe('TaskKanbanView 列完整性 (B2)', () => {
  it('应渲染全部 7 个状态列', () => {
    render(
      <TaskKanbanView
        tasks={[]}
        onSelectTask={() => {}}
        onUpdateTaskStatus={() => {}}
      />
    )
    // 全部 7 个 TaskStatus 均应作为看板列出现
    expect(screen.getByText('待办')).toBeTruthy()
    expect(screen.getByText('进行中')).toBeTruthy()
    expect(screen.getByText('测试中')).toBeTruthy()
    expect(screen.getByText('受阻')).toBeTruthy()
    expect(screen.getByText('已完成')).toBeTruthy()
    expect(screen.getByText('已取消')).toBeTruthy()
    expect(screen.getByText('已关闭')).toBeTruthy()
  })
})

describe('TaskKanbanView 拖拽键盘替代 (C4 / WCAG 2.1.1)', () => {
  it('移动按钮键盘可达且触发状态变更', () => {
    // SUPER_ADMIN bypasses the task:update permission gate so buttons render.
    useAuthStore.setState({
      permissions: [],
      userInfo: {
        id: 1, username: 'admin', email: 'a@x.com', status: 1,
        createTime: '', updateTime: '',
        roles: [{ id: 1, roleName: 'Admin', roleCode: 'SUPER_ADMIN' }]
      }
    })

    const onUpdate = vi.fn()
    render(
      <TaskKanbanView
        tasks={[taskFixture({ status: TaskStatus.TODO })]}
        onSelectTask={() => {}}
        onUpdateTaskStatus={onUpdate}
      />
    )

    // The card lives in the TODO (first) column, so the "previous" button is
    // disabled and the "next" button advances status to IN_PROGRESS.
    const nextBtn = screen.getByLabelText('移到后一状态')
    expect(nextBtn).not.toBeNull()
    // A native <button> is keyboard-reachable (Tab + Enter); firing the click
    // exercises the same handler the keyboard path activates.
    fireEvent.click(nextBtn)
    expect(onUpdate).toHaveBeenCalledTimes(1)
    expect(onUpdate).toHaveBeenCalledWith(1, TaskStatus.IN_PROGRESS)
  })

  it('首列任务的前移按钮被禁用,无法越界', () => {
    useAuthStore.setState({
      permissions: [],
      userInfo: {
        id: 1, username: 'admin', email: 'a@x.com', status: 1,
        createTime: '', updateTime: '',
        roles: [{ id: 1, roleName: 'Admin', roleCode: 'SUPER_ADMIN' }]
      }
    })

    const onUpdate = vi.fn()
    render(
      <TaskKanbanView
        tasks={[taskFixture({ status: TaskStatus.TODO })]}
        onSelectTask={() => {}}
        onUpdateTaskStatus={onUpdate}
      />
    )

    const prevBtn = screen.getByLabelText('移到前一状态')
    expect(prevBtn).toHaveProperty('disabled', true)
    fireEvent.click(prevBtn)
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('缺少 task:update 权限时不渲染移动按钮', () => {
    // Non-admin without the permission: buttons must not render (matches drag gating).
    useAuthStore.setState({
      permissions: [],
      userInfo: {
        id: 2, username: 'dev', email: 'dev@x.com', status: 1,
        createTime: '', updateTime: '',
        roles: [{ id: 2, roleName: 'Dev', roleCode: 'DEVELOPER' }]
      }
    })

    render(
      <TaskKanbanView
        tasks={[taskFixture({ status: TaskStatus.TODO })]}
        onSelectTask={() => {}}
        onUpdateTaskStatus={() => {}}
      />
    )

    expect(screen.queryByLabelText('移到后一状态')).toBeNull()
    expect(screen.queryByLabelText('移到前一状态')).toBeNull()
  })
})
