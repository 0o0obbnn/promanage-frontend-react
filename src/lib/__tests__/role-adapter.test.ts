import { describe, it, expect } from 'vitest'
import { normalizeRoleCode, getPrimaryRole } from '../role-adapter'
import type { UserInfo } from '@/schemas/auth'

const makeUser = (code: string): UserInfo => ({
  id: 1,
  username: 'test',
  email: 't@t.com',
  status: 0,
  createTime: '',
  updateTime: '',
  roles: [{ id: 1, roleName: 'test', roleCode: code }],
})

describe('normalizeRoleCode', () => {
  it('strips ROLE_ prefix', () => {
    expect(normalizeRoleCode('ROLE_DEVELOPER')).toBe('DEVELOPER')
  })

  it('passes through clean codes', () => {
    expect(normalizeRoleCode('DEVELOPER')).toBe('DEVELOPER')
  })

  it('maps ROLE_TESTER → QA', () => {
    expect(normalizeRoleCode('ROLE_TESTER')).toBe('QA')
  })

  it('maps ROLE_PM → PROJECT_MANAGER', () => {
    expect(normalizeRoleCode('ROLE_PM')).toBe('PROJECT_MANAGER')
  })

  it('maps ROLE_MANAGER → PROJECT_MANAGER', () => {
    expect(normalizeRoleCode('ROLE_MANAGER')).toBe('PROJECT_MANAGER')
  })

  it('maps ROLE_ADMIN → SUPER_ADMIN', () => {
    expect(normalizeRoleCode('ROLE_ADMIN')).toBe('SUPER_ADMIN')
  })

  it('maps unknown roles to null', () => {
    expect(normalizeRoleCode('ROLE_VIEWER')).toBeNull()
    expect(normalizeRoleCode('SOMETHING_ELSE')).toBeNull()
  })
})

describe('getPrimaryRole', () => {
  it('extracts the first role from user info', () => {
    expect(getPrimaryRole(makeUser('ROLE_SUPER_ADMIN'))).toBe('SUPER_ADMIN')
  })

  it('returns null for null user', () => {
    expect(getPrimaryRole(null)).toBeNull()
  })

  it('returns null for user with no roles', () => {
    const user: UserInfo = { ...makeUser('ROLE_DEVELOPER'), roles: [] }
    expect(getPrimaryRole(user)).toBeNull()
  })

  it('prioritizes SUPER_ADMIN if present in any of the roles', () => {
    const user: UserInfo = {
      ...makeUser('ROLE_DEVELOPER'),
      roles: [
        { id: 1, roleName: 'Developer', roleCode: 'ROLE_DEVELOPER' },
        { id: 2, roleName: 'Super Admin', roleCode: 'ROLE_SUPER_ADMIN' }
      ]
    }
    expect(getPrimaryRole(user)).toBe('SUPER_ADMIN')
  })

  it('returns null if all roles are unrecognized', () => {
    const user: UserInfo = {
      ...makeUser('ROLE_DEVELOPER'),
      roles: [
        { id: 1, roleName: 'Ghost', roleCode: 'ROLE_GHOST' }
      ]
    }
    expect(getPrimaryRole(user)).toBeNull()
  })
})
