import { describe, it, expect, vi, beforeEach } from 'vitest'
import { get, post } from '@/api/request'
import { changeApi } from '../change'

vi.mock('@/api/request', () => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  del: vi.fn(),
  default: vi.fn()
}))

describe('changeApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists change requests with pagination and projectId', async () => {
    const mockList = { list: [], total: 0, page: 1, pageSize: 20, totalPages: 0 }
    vi.mocked(get).mockResolvedValueOnce(mockList)
    
    const result = await changeApi.list({ projectId: 1, page: 1, pageSize: 20 })
    expect(get).toHaveBeenCalledWith('/api/v1/projects/1/change-requests', { params: { page: 1, pageSize: 20 } })
    expect(result).toEqual(mockList)
  })

  it('lists change requests with pagination without projectId', async () => {
    const mockList = { list: [], total: 0, page: 1, pageSize: 20, totalPages: 0 }
    vi.mocked(get).mockResolvedValueOnce(mockList)
    
    const result = await changeApi.list({ page: 1, pageSize: 20 })
    expect(get).toHaveBeenCalledWith('/api/v1/change-requests', { params: { page: 1, pageSize: 20 } })
    expect(result).toEqual(mockList)
  })

  it('fetches single change request by id', async () => {
    const mockDetail = { id: 1, title: 'Test', status: 'DRAFT' }
    vi.mocked(get).mockResolvedValueOnce(mockDetail)
    
    const result = await changeApi.detail(1)
    expect(get).toHaveBeenCalledWith('/api/v1/change-requests/1')
    expect(result).toEqual(mockDetail)
  })

  it('approves change request', async () => {
    const mockApprove = { id: 1, status: 'APPROVED' }
    vi.mocked(post).mockResolvedValueOnce(mockApprove)

    const result = await changeApi.approve(1, { status: 'APPROVED', comment: 'LGTM' })
    expect(post).toHaveBeenCalledWith('/api/v1/change-requests/1/approve', { status: 'APPROVED', comment: 'LGTM' })
    expect(result).toEqual(mockApprove)
  })

  it('submits change request for review (DRAFT→SUBMITTED)', async () => {
    const mockSubmit = { id: 1, status: 'SUBMITTED' }
    vi.mocked(post).mockResolvedValueOnce(mockSubmit)

    const result = await changeApi.submit(1)
    expect(post).toHaveBeenCalledWith('/api/v1/change-requests/1/submit')
    expect(result).toEqual(mockSubmit)
  })

  it('reopens change request (REJECTED/CLOSED→DRAFT)', async () => {
    vi.mocked(post).mockResolvedValueOnce(undefined)
    await changeApi.reopen(1)
    expect(post).toHaveBeenCalledWith('/api/v1/change-requests/1/reopen')
  })
})
