import { describe, it, expect } from 'vitest'
import { ApiError, isApiError } from '../errors'

describe('ApiError', () => {
  it('stores status, message, and code', () => {
    const err = new ApiError('权限不足', 403, 'FORBIDDEN')
    expect(err.status).toBe(403)
    expect(err.message).toBe('权限不足')
    expect(err.code).toBe('FORBIDDEN')
    expect(err.name).toBe('ApiError')
  })

  it('works without code', () => {
    const err = new ApiError('服务器错误', 500)
    expect(err.status).toBe(500)
    expect(err.code).toBeUndefined()
  })

  it('isApiError returns true for ApiError', () => {
    expect(isApiError(new ApiError('x', 500))).toBe(true)
  })

  it('isApiError returns false for plain Error', () => {
    expect(isApiError(new Error('x'))).toBe(false)
  })

  it('isApiError returns false for non-error values', () => {
    expect(isApiError(null)).toBe(false)
    expect(isApiError('string')).toBe(false)
    expect(isApiError(42)).toBe(false)
  })
})
