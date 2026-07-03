import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TaskKanbanView } from '../TaskKanbanView'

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
