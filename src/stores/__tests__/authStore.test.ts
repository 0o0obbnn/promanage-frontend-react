import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { useAuthStore } from '../useAuthStore'
import * as authApi from '@/api/modules/auth'

vi.mock('@/api/modules/auth', () => ({
  login: vi.fn(),
  logout: vi.fn(),
  getCurrentUser: vi.fn(),
  getUserPermissions: vi.fn()
}))

describe('useAuthStore', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
    // Reset state
    const { logout } = useAuthStore.getState()
    logout()
  })

  afterEach(() => {
    localStorage.clear()
  })

  it('should initialize with default states', () => {
    const state = useAuthStore.getState()
    expect(state.token).toBe('')
    expect(state.refreshToken).toBe('')
    expect(state.userInfo).toBeNull()
    expect(state.isLoggedIn()).toBe(false)
    expect(state.permissions).toEqual([])
  })

  it('should handle successful login', async () => {
    const mockUser = { id: 1, username: 'testuser', email: 'test@example.com', realName: 'Test User', roles: [{ roleCode: 'ROLE_DEVELOPER' }] }
    vi.mocked(authApi.login).mockResolvedValueOnce({
      token: 'mock-token',
      refreshToken: 'mock-refresh-token',
      userInfo: mockUser,
      tokenType: 'Bearer',
      expiresIn: 3600
    })

    vi.mocked(authApi.getUserPermissions).mockResolvedValueOnce(['sys:user:view'])

    const result = await useAuthStore.getState().login('test@example.com', 'password123')
    
    expect(result.success).toBe(true)
    
    const state = useAuthStore.getState()
    expect(state.token).toBe('mock-token')
    expect(state.refreshToken).toBe('mock-refresh-token')
    expect(state.userInfo).toEqual(mockUser)
    expect(state.isLoggedIn()).toBe(true)
    expect(state.permissions).toEqual(['sys:user:view'])
    expect(state.userName()).toBe('Test User')
    expect(state.userRole()).toBe('DEVELOPER')
  })

  it('should handle logout', async () => {
    vi.mocked(authApi.logout).mockResolvedValueOnce()
    
    await useAuthStore.getState().logout()
    
    const state = useAuthStore.getState()
    expect(state.token).toBe('')
    expect(state.userInfo).toBeNull()
    expect(state.isLoggedIn()).toBe(false)
  })
})
