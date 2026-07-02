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

  it('携带 RFC 9457 扩展字段（title/detail/fieldErrors/traceId）', () => {
    const err = new ApiError('项目名称已存在', 409, '4002', {
      title: '项目名称已存在',
      detail: "名称 'X' 已被使用",
      fieldErrors: [{ field: 'name', message: '已存在' }],
      traceId: 'a1b2c3',
    })
    expect(err.title).toBe('项目名称已存在')
    expect(err.detail).toBe("名称 'X' 已被使用")
    expect(err.fieldErrors).toEqual([{ field: 'name', message: '已存在' }])
    expect(err.traceId).toBe('a1b2c3')
  })

  it('无扩展字段时新字段为 undefined（向后兼容）', () => {
    const err = new ApiError('错误', 500)
    expect(err.title).toBeUndefined()
    expect(err.detail).toBeUndefined()
    expect(err.fieldErrors).toBeUndefined()
    expect(err.traceId).toBeUndefined()
  })
})
