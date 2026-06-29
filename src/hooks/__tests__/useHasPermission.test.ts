import { renderHook, act } from '@testing-library/react'
import { useHasPermission } from '../useHasPermission'
import { useAuthStore } from '@/stores/useAuthStore'
import { describe, it, expect, beforeEach } from 'vitest'

describe('useHasPermission', () => {
  beforeEach(() => {
    useAuthStore.setState({
      permissions: [],
      token: '',
      refreshToken: '',
      userInfo: null,
      permissionLoadState: 'idle',
      permissionLoadError: null
    })
  })

  it('should return true when permission exists', () => {
    useAuthStore.setState({ permissions: ['project:view', 'project:write'] })
    const { result } = renderHook(() => useHasPermission('project:write'))
    expect(result.current).toBe(true)
  })

  it('should return false when permission does not exist', () => {
    useAuthStore.setState({ permissions: ['project:view'] })
    const { result } = renderHook(() => useHasPermission('project:write'))
    expect(result.current).toBe(false)
  })

  it('should reactively update when permissions change dynamically', () => {
    const { result } = renderHook(() => useHasPermission('project:write'))
    expect(result.current).toBe(false)

    act(() => {
      useAuthStore.setState({ permissions: ['project:write'] })
    })
    expect(result.current).toBe(true)
  })
})
