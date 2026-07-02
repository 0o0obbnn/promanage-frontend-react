import { describe, it, expect, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useSafeInput } from '../useSafeInput'
import { useLazyLoad } from '../useLazyLoad'
import { useWebSocket } from '../useWebSocket'
import { WebSocketClient } from '@/utils/websocket-client'
import { WebSocketMessageType } from '@/types/websocket'

describe('useSafeInput Hook', () => {
  it('should sanitize HTML inputs to prevent XSS', () => {
    const { result } = renderHook(() => useSafeInput())
    const rawInput = '<script>alert("xss")</script>Hello <img src="x" onerror="alert(1)">World'
    const cleanInput = result.current.sanitize(rawInput)
    expect(cleanInput).toBe('Hello World')
  })
})

describe('useLazyLoad Hook', () => {
  it('should set up IntersectionObserver and observe ref', () => {
    const observeSpy = vi.fn()
    const disconnectSpy = vi.fn()
    
    const mockIntersectionObserver = vi.fn().mockImplementation(() => ({
      observe: observeSpy,
      disconnect: disconnectSpy
    }))
    
    vi.stubGlobal('IntersectionObserver', mockIntersectionObserver)

    const mockElement = document.createElement('div')
    const ref = { current: mockElement }
    const callback = vi.fn()

    const { unmount } = renderHook(() => useLazyLoad(ref, callback))

    expect(mockIntersectionObserver).toHaveBeenCalled()
    expect(observeSpy).toHaveBeenCalledWith(mockElement)

    unmount()
    expect(disconnectSpy).toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})

describe('useWebSocket Hook', () => {
  it('should subscribe on mount and unsubscribe on unmount', () => {
    const onSpy = vi.fn()
    const offSpy = vi.fn()
    
    // 测试替身:仅实现 on/off,其余按 WebSocketClient 解释。
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    const mockClient = {
      on: onSpy,
      off: offSpy
    } as unknown as WebSocketClient

    const callback = vi.fn()
    const { unmount } = renderHook(() => useWebSocket(mockClient, WebSocketMessageType.NOTIFICATION, callback))

    expect(onSpy).toHaveBeenCalledWith(WebSocketMessageType.NOTIFICATION, expect.any(Function))

    unmount()
    expect(offSpy).toHaveBeenCalledWith(WebSocketMessageType.NOTIFICATION, expect.any(Function))
  })
})
