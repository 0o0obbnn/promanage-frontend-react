import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useScopeStore } from '../useScopeStore'
import { useAuthStore } from '../useAuthStore'
import { UserRole } from '@/types/global'

vi.mock('../useAuthStore', () => {
  const store = {
    userRole: vi.fn(() => 'SUPER_ADMIN')
  }
  return {
    useAuthStore: {
      getState: () => store
    }
  }
})

describe('useScopeStore', () => {
  beforeEach(() => {
    vi.mocked(useAuthStore.getState().userRole).mockReturnValue('SUPER_ADMIN')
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
    scope.enterPreview(UserRole.DEVELOPER)

    expect(useScopeStore.getState().previewRole).toBe(UserRole.DEVELOPER)
    expect(useScopeStore.getState().isPreviewing()).toBe(true)
  })

  it('should not set previewRole if user is not SUPER_ADMIN', () => {
    const authStore = useAuthStore.getState()
    vi.spyOn(authStore, 'userRole').mockReturnValue('DEVELOPER')
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    const scope = useScopeStore.getState()
    scope.enterPreview(UserRole.PROJECT_MANAGER)

    expect(useScopeStore.getState().previewRole).toBeNull()
    expect(warnSpy).toHaveBeenCalledWith('[useScopeStore] Only SUPER_ADMIN can enter preview mode')
  })

  it('should exit preview mode', () => {
    const scope = useScopeStore.getState()
    scope.enterPreview(UserRole.DEVELOPER)
    scope.exitPreview()

    expect(useScopeStore.getState().previewRole).toBeNull()
    expect(useScopeStore.getState().isPreviewing()).toBe(false)
  })

  it('should limit audit buffer size to 200 items', () => {
    const scope = useScopeStore.getState()
    for (let i = 0; i < 250; i++) {
      scope.pushAudit({
        traceId: `id-${i}`,
        role: UserRole.SUPER_ADMIN,
        scope: 'test',
        action: 'test',
        timestamp: new Date().toISOString()
      })
    }

    expect(useScopeStore.getState().auditBuffer.length).toBe(200)
    expect(useScopeStore.getState().auditBuffer[0]?.traceId).toBe('id-50')
  })
})
