import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Bug, BugStatus, BugSeverity, TestCasePriority } from '@/types/test'
import { useAuthStore } from '@/stores/useAuthStore'

// Mock react-router-dom hooks used by BugList
vi.mock('react-router-dom', () => ({
  useNavigate: () => () => {},
  useSearchParams: () => {
    const sp = new URLSearchParams('?view=kanban')
    return [sp, () => {}]
  }
}))

// Mock the hooks so we control rendered bugs without hitting the API layer
vi.mock('@/hooks/useTest', () => ({
  useBugs: () => ({
    data: { list: bugFixture(), page: 1, pageSize: 100, total: 1, totalPages: 1 },
    isLoading: false
  }),
  useCreateBug: () => ({ mutateAsync: vi.fn(), isPending: false, reset: vi.fn() }),
  useUpdateBugStatus: () => ({ mutateAsync: vi.fn(), isPending: false, reset: vi.fn() })
}))

vi.mock('@/hooks/useProject', () => ({
  useProjects: () => ({ data: { list: [{ id: 1, name: 'Demo' }] } }),
  useProjectMembers: () => ({ data: { list: [] } })
}))

// Import AFTER mocks are registered so the component picks them up
const { BugList } = await import('../bugs')

/** Build a single OPEN bug for the kanban fixture. */
function bugFixture(): Bug[] {
  return [
    {
      id: 101,
      title: '登录按钮点击无响应',
      description: '描述',
      severity: BugSeverity.MAJOR,
      priority: TestCasePriority.HIGH,
      status: BugStatus.OPEN,
      projectId: 1,
      stepsToReproduce: [],
      reporter: { id: 1, name: 'tester' },
      tags: [],
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z'
    }
  ]
}

/** Render the kanban and return the first bug card element. */
function renderKanbanCard(): HTMLElement {
  render(<BugList projectId={1} showHeader={false} />)
  // The card holds the bug title as an <h4>
  const card = screen.getByText('登录按钮点击无响应').closest<HTMLElement>('[class*="rounded-xl"]')
  if (!card) throw new Error('bug card not rendered')
  return card
}

describe('BugList 拖拽权限校验 (B7)', () => {
  beforeEach(() => {
    useAuthStore.setState({
      permissions: [],
      userInfo: {
        id: 2, username: 'dev', email: 'dev@x.com', status: 1,
        createTime: '', updateTime: '',
        roles: [{ id: 2, roleName: 'Dev', roleCode: 'DEVELOPER' }]
      }
    })
  })

  it('拥有 testcase:update 权限时卡片可拖拽', () => {
    useAuthStore.setState({ permissions: ['testcase:update'] })
    const card = renderKanbanCard()
    expect(card.draggable).toBe(true)
  })

  it('缺少 testcase:update 权限时卡片不可拖拽', () => {
    useAuthStore.setState({ permissions: [] })
    const card = renderKanbanCard()
    expect(card.draggable).toBe(false)
  })

  it('SUPER_ADMIN 旁路:无显式权限仍可拖拽', () => {
    useAuthStore.setState({
      permissions: [],
      userInfo: {
        id: 1, username: 'admin', email: 'a@x.com', status: 1,
        createTime: '', updateTime: '',
        roles: [{ id: 1, roleName: 'Admin', roleCode: 'SUPER_ADMIN' }]
      }
    })
    const card = renderKanbanCard()
    expect(card.draggable).toBe(true)
  })
})
