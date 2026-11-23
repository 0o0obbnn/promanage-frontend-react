import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useScopeStore } from '../useScopeStore'
import { useAuthStore } from '../useAuthStore'
import type { UserInfo } from '@/schemas/auth'

// vi.mock 会被提升,工厂内不能引用外部变量,用 vi.hoisted 共享。
const { adminUser, state } = vi.hoisted(() => {
  const adminUser: UserInfo = {
    id: 1,
    username: 'admin',
    email: 'admin@example.com',
    status: 1,
    createTime: '',
    updateTime: '',
    roles: [{ id: 1, roleName: 'Super Admin', roleCode: 'SUPER_ADMIN' }]
  }
  return {
    adminUser,
    state: { userInfo: adminUser }
  }
})

vi.mock('../useAuthStore', () => {
  return {
    useAuthStore: {
      getState: () => state
    }
  }
})


describe('useScopeStore', () => {
  beforeEach(() => {
    useAuthStore.getState().userInfo = adminUser
    useScopeStore.getState().exitPreview()
    useScopeStore.getState().flushAudit()
    vi.clearAllMocks()
  })

  it('should initialize with no previewRole', () => {
    expect(useScopeStore.getState().previewRole).toBeNull()
    expect(useScopeStore.getState().isPreviewing()).toBe(false)
  })

  it('should set previewRole if user is SUPER_ADMIN', () => {
    const scope = useScopeStore.getState()
    scope.enterPreview('DEVELOPER')

    expect(useScopeStore.getState().previewRole).toBe('DEVELOPER')
    expect(useScopeStore.getState().isPreviewing()).toBe(true)
  })

  it('should not set previewRole if user is not SUPER_ADMIN', () => {
    useAuthStore.getState().userInfo = {
      ...adminUser,
      roles: [{ id: 2, roleName: 'Developer', roleCode: 'DEVELOPER' }]
    }
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    const scope = useScopeStore.getState()
    scope.enterPreview('PROJECT_MANAGER')

    expect(useScopeStore.getState().previewRole).toBeNull()
    expect(warnSpy).toHaveBeenCalledWith('[useScopeStore] Only SUPER_ADMIN can enter preview mode')
  })

  it('should exit preview mode', () => {
    const scope = useScopeStore.getState()
    scope.enterPreview('DEVELOPER')
    scope.exitPreview()

    expect(useScopeStore.getState().previewRole).toBeNull()
    expect(useScopeStore.getState().isPreviewing()).toBe(false)
  })

  it('should limit audit buffer size to 200 items', () => {
    const scope = useScopeStore.getState()
    for (let i = 0; i < 250; i++) {
      scope.pushAudit({
        traceId: `id-${i}`,
        role: 'SUPER_ADMIN',
        scope: 'test',
        action: 'write',
        timestamp: new Date().toISOString()
      })
    }

    expect(useScopeStore.getState().auditBuffer.length).toBe(200)
    expect(useScopeStore.getState().auditBuffer[0]?.traceId).toBe('id-50')
  })
})
