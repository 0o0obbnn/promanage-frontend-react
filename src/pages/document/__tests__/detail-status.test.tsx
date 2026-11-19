import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { useAuthStore } from '@/stores/useAuthStore'
import type { Document } from '@/types/document'

// --- Mocks -------------------------------------------------------------

// react-router-dom: provide a stable documentId via useParams.
vi.mock('react-router-dom', () => ({
  useNavigate: () => () => {},
  useParams: () => ({ id: '1' }),
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  )
}))

// Heavy libraries imported by detail.tsx that jsdom cannot render.
vi.mock('@uiw/react-md-editor', () => ({
  default: { Markdown: () => null }
}))
vi.mock('xlsx', () => ({ default: { write: () => new Uint8Array() } }))

// Document data + mutation hooks — control rendered state and spy on update.
const updateSpy = vi.fn()
vi.mock('@/hooks/useDocument', () => ({
  useDocumentDetail: () => ({ data: docFixture(), isLoading: false, error: null }),
  useDocumentVersions: () => ({ data: [] }),
  useDocumentComments: () => ({ data: [] }),
  useRollbackVersion: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useAddComment: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteComment: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteDocument: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateDocument: () => ({
    mutate: updateSpy,
    mutateAsync: vi.fn(),
    isPending: false
  }),
  useUploadDocumentVersion: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useAddAnnotation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useAcceptAnnotation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUndoAcceptAnnotation: () => ({ mutateAsync: vi.fn(), isPending: false })
}))

// useEffectiveRole: return null so only `isAuthor` gates canModify.
vi.mock('@/hooks/useEffectiveRole', () => ({
  useEffectiveRole: () => null
}))

// Stub the heavy child components (form modal, previews, sidebar) so the test
// stays focused on the detail page status-transition control without pulling
// in their own query/mutation dependencies.
vi.mock('../components/DocumentFormModal', () => ({
  DocumentFormModal: () => null
}))
vi.mock('../components/AnnotationSidebar', () => ({
  AnnotationSidebar: () => null
}))
vi.mock('../components/DocumentDiffModal', () => ({
  DocumentDiffModal: () => null
}))
vi.mock('../components/DocumentViewerToolbar', () => ({
  DocumentViewerToolbar: () => null
}))
vi.mock('../components/DocumentRelationsPanel', () => ({
  DocumentRelationsPanel: () => null
}))

// Import the component AFTER mocks are registered.
const { default: DocumentDetail } = await import('../detail')

/** Minimal valid Document fixture (DRAFT status). */
function docFixture(overrides: Partial<Document> = {}): Document {
  return {
    id: 1,
    name: '状态流转测试文档.md',
    projectId: 1,
    fileType: 'OTHER',
    size: 0,
    version: '1.0',
    tags: [],
    author: { id: 1, name: 'tester' },
    status: 'DRAFT',
    url: '',
    downloadCount: 0,
    viewCount: 0,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides
  }
}

function setAuthAsAuthor() {
  useAuthStore.setState({
    userInfo: {
      id: 1,
      username: 'tester',
      email: 't@x.com',
      status: 1,
      createTime: '',
      updateTime: '',
      roles: [{ id: 1, roleName: 'Dev', roleCode: 'DEVELOPER' }]
    },
    permissions: []
  })
}

describe('文档状态流转 (B5)', () => {
  beforeEach(() => {
    updateSpy.mockReset()
    setAuthAsAuthor()
  })

  it('文档作者可见状态选择下拉框', () => {
    render(<DocumentDetail />)
    const select = screen.getByLabelText('变更文档状态')
    expect(select).toBeTruthy()
    // All 6 statuses are options
    expect(select.querySelectorAll('option').length).toBe(6)
    // Current status (DRAFT) is the selected value
    expect(select).toHaveValue('DRAFT')
  })

  it('选择新状态时调用 update 并传入 { status }', () => {
    render(<DocumentDetail />)
    const select = screen.getByLabelText('变更文档状态')

    fireEvent.change(select, { target: { value: 'UNDER_REVIEW' } })

    expect(updateSpy).toHaveBeenCalledTimes(1)
    expect(updateSpy).toHaveBeenCalledWith(
      { id: 1, data: { status: 'UNDER_REVIEW' } },
      expect.objectContaining({ onError: expect.any(Function) })
    )
  })

  it('无修改权限时只展示状态标签而非下拉框', () => {
    // Non-author, non-PM/admin → canModify is false
    useAuthStore.setState({
      userInfo: {
        id: 999, // different from doc.author.id (1)
        username: 'other',
        email: 'o@x.com',
        status: 1,
        createTime: '',
        updateTime: '',
        roles: [{ id: 2, roleName: 'Dev', roleCode: 'DEVELOPER' }]
      },
      permissions: []
    })

    render(<DocumentDetail />)
    expect(screen.queryByLabelText('变更文档状态')).toBeNull()
    // The read-only badge(s) are shown instead — header + properties card both
    // render "草稿", so assert at least one is present.
    expect(screen.getAllByText('草稿').length).toBeGreaterThanOrEqual(1)
  })
})
