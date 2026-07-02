import { describe, it, expect } from 'vitest'
import { ApiError } from '../errors'
import { toFieldErrorMap, getFieldErrors, hasFieldErrors } from '../form-errors'

describe('form-errors helpers', () => {
  it('toFieldErrorMap 将 fieldErrors[] 转为 { field: message }', () => {
    const err = new ApiError('校验失败', 422, undefined, {
      fieldErrors: [
        { field: 'name', message: '不能为空' },
        { field: 'email', message: '格式不正确' },
      ],
    })
    expect(toFieldErrorMap(err)).toEqual({
      name: '不能为空',
      email: '格式不正确',
    })
  })

  it('toFieldErrorMap 对无 fieldErrors 的错误返回空对象', () => {
    expect(toFieldErrorMap(new ApiError('x', 500))).toEqual({})
    expect(toFieldErrorMap(null)).toEqual({})
    expect(toFieldErrorMap(new Error('plain'))).toEqual({})
  })

  it('getFieldErrors 返回数组或空数组', () => {
    const withErrors = new ApiError('x', 422, undefined, {
      fieldErrors: [{ field: 'a', message: 'b' }],
    })
    expect(getFieldErrors(withErrors)).toEqual([{ field: 'a', message: 'b' }])
    expect(getFieldErrors(new ApiError('x', 500))).toEqual([])
  })

  it('hasFieldErrors 类型守卫：仅 fieldErrors 非空时为 true', () => {
    const withErrors = new ApiError('x', 422, undefined, {
      fieldErrors: [{ field: 'a', message: 'b' }],
    })
    const without = new ApiError('x', 500)
    expect(hasFieldErrors(withErrors)).toBe(true)
    expect(hasFieldErrors(without)).toBe(false)
    // 类型收窄：hasFieldErrors 守卫确保 fieldErrors 非空
    if (hasFieldErrors(withErrors) && withErrors.fieldErrors) {
      expect(withErrors.fieldErrors.length).toBe(1)
    }
  })
})
