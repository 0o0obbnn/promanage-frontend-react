import { describe, it, expect } from 'vitest'
import { isSuperAdmin, hasAnyPermission, hasAllPermissions, can } from '../permissions'

describe('permissions', () => {
  describe('isSuperAdmin', () => {
    it('returns true when SUPER_ADMIN in roleCodes', () => {
      expect(isSuperAdmin(['SUPER_ADMIN', 'DEVELOPER'])).toBe(true)
    })
    it('returns false when SUPER_ADMIN not in roleCodes', () => {
      expect(isSuperAdmin(['DEVELOPER'])).toBe(false)
    })
    it('returns false for empty', () => {
      expect(isSuperAdmin([])).toBe(false)
    })
  })

  describe('hasAnyPermission (OR)', () => {
    it('returns true if user has any of required', () => {
      expect(hasAnyPermission(['task:read'], ['task:read', 'bug:read'])).toBe(true)
    })
    it('returns false if user has none', () => {
      expect(hasAnyPermission([], ['task:read'])).toBe(false)
    })
  })

  describe('hasAllPermissions (AND)', () => {
    it('returns true only if user has all required', () => {
      expect(hasAllPermissions(['task:read', 'bug:read'], ['task:read', 'bug:read'])).toBe(true)
      expect(hasAllPermissions(['task:read'], ['task:read', 'bug:read'])).toBe(false)
    })
  })

  describe('can (unified, with SUPER_ADMIN bypass)', () => {
    it('SUPER_ADMIN bypasses any permission check', () => {
      expect(can([], ['task:read'], true, ['SUPER_ADMIN'])).toBe(true)
    })
    it('empty required = allowed (no permission needed)', () => {
      expect(can([], [], true, ['DEVELOPER'])).toBe(true)
    })
    it('non-admin respects OR logic', () => {
      expect(can(['task:read'], ['task:read'], true, ['DEVELOPER'])).toBe(true)
      expect(can([], ['task:read'], true, ['DEVELOPER'])).toBe(false)
    })
    it('non-admin respects AND logic', () => {
      expect(can(['task:read', 'bug:read'], ['task:read', 'bug:read'], false, ['DEVELOPER'])).toBe(true)
      expect(can(['task:read'], ['task:read', 'bug:read'], false, ['DEVELOPER'])).toBe(false)
    })
  })
})
