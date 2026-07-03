import { describe, it, expect, vi } from 'vitest'
import * as userApi from '@/api/modules/user'

vi.mock('@/api/request', () => ({
  put: vi.fn().mockResolvedValue({}),
  get: vi.fn().mockResolvedValue({}),
  post: vi.fn().mockResolvedValue({}),
  del: vi.fn().mockResolvedValue({})
}))

import { put } from '@/api/request'

describe('admin 假成功消除 (A5)', () => {
  it('userApi.assignRoles 调用 PUT /api/v1/users/{id}/roles', async () => {
    await userApi.assignRoles(1, [2, 3])
    expect(put).toHaveBeenCalledWith('/api/v1/users/1/roles', { roleIds: [2, 3] })
  })
})
