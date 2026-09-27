import { describe, it, expect } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useSafeInput } from '../useSafeInput'

describe('useSafeInput Hook', () => {
  it('should sanitize HTML inputs to prevent XSS', () => {
    const { result } = renderHook(() => useSafeInput())
    const rawInput = '<script>alert("xss")</script>Hello <img src="x" onerror="alert(1)">World'
    const cleanInput = result.current.sanitize(rawInput)
    expect(cleanInput).toBe('Hello World')
  })
})
