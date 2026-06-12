import { describe, it, expect } from 'vitest'
import { LoginResponseSchema, UserInfoSchema, UserRoleSchema } from '../auth'

describe('UserRoleSchema', () => {
  it('accepts valid roles', () => {
    expect(() => UserRoleSchema.parse('SUPER_ADMIN')).not.toThrow()
    expect(() => UserRoleSchema.parse('DEVELOPER')).not.toThrow()
    expect(() => UserRoleSchema.parse('QA')).not.toThrow()
    expect(() => UserRoleSchema.parse('EXTERNAL_VENDOR')).not.toThrow()
  })

  it('rejects unknown roles', () => {
    expect(() => UserRoleSchema.parse('VIEWER')).toThrow()
    expect(() => UserRoleSchema.parse('TESTER')).toThrow()
    expect(() => UserRoleSchema.parse('ROLE_DEVELOPER')).toThrow()
    expect(() => UserRoleSchema.parse('')).toThrow()
  })
})

describe('UserInfoSchema', () => {
  it('parses valid UserInfo with roles', () => {
    const result = UserInfoSchema.safeParse({
      id: 1,
      username: 'admin',
      email: 'a@b.com',
      status: 0,
      createTime: '2026-01-01',
      updateTime: '2026-01-01',
      roles: [{ id: 1, roleName: '超管', roleCode: 'ROLE_SUPER_ADMIN' }],
    })
    expect(result.success).toBe(true)
  })

  it('parses UserInfo with optional fields', () => {
    const result = UserInfoSchema.safeParse({
      id: 1,
      username: 'admin',
      email: 'a@b.com',
      status: 0,
      realName: '管理员',
      avatar: 'https://example.com/a.png',
      phone: '1234567890',
      bio: 'hello',
      department: 'Engineering',
      position: 'Lead',
      createTime: '2026-01-01',
      updateTime: '2026-01-01',
      roles: [],
    })
    expect(result.success).toBe(true)
  })

  it('rejects missing required fields', () => {
    const result = UserInfoSchema.safeParse({
      id: 1,
      username: 'admin',
      // missing email, status, createTime, updateTime, roles
    })
    expect(result.success).toBe(false)
  })
})

describe('LoginResponseSchema', () => {
  it('parses a complete login response', () => {
    const result = LoginResponseSchema.safeParse({
      token: 'abc',
      refreshToken: 'def',
      tokenType: 'Bearer',
      expiresIn: 3600,
      userInfo: {
        id: 1,
        username: 'admin',
        email: 'a@b.com',
        status: 0,
        createTime: '2026-01-01',
        updateTime: '2026-01-01',
        roles: [{ id: 1, roleName: '超管', roleCode: 'ROLE_SUPER_ADMIN' }],
      },
    })
    expect(result.success).toBe(true)
  })

  it('rejects login response with missing token', () => {
    const result = LoginResponseSchema.safeParse({
      refreshToken: 'def',
      tokenType: 'Bearer',
      expiresIn: 3600,
      userInfo: {
        id: 1,
        username: 'admin',
        email: 'a@b.com',
        status: 0,
        createTime: '2026-01-01',
        updateTime: '2026-01-01',
        roles: [],
      },
    })
    expect(result.success).toBe(false)
  })
})
