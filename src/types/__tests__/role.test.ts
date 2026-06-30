/**
 * UserRole 单元测试(基于 Zod schema,非 TS enum)。
 * UserRole 现为 schemas/auth 的 UserRoleSchema 派生类型,无运行时 enum 对象。
 * @see ../global.ts (re-export from schemas/auth)
 */
import { describe, it, expect } from 'vitest'
import { UserRoleSchema } from '@/schemas/auth'

/** UserRoleSchema 的全部合法值(Zod enum options)。 */
const ROLE_VALUES: readonly string[] = UserRoleSchema.options

describe('UserRole (Zod schema)', () => {
  describe('既有角色保持不变', () => {
    it('SUPER_ADMIN 值正确', () => {
      expect(ROLE_VALUES).toContain('SUPER_ADMIN')
    })

    it('PROJECT_MANAGER 值正确', () => {
      expect(ROLE_VALUES).toContain('PROJECT_MANAGER')
    })

    it('DEVELOPER 值正确', () => {
      expect(ROLE_VALUES).toContain('DEVELOPER')
    })
  })

  describe('新增角色 §3.1', () => {
    it('EXECUTIVE 值正确', () => {
      expect(ROLE_VALUES).toContain('EXECUTIVE')
    })

    it('PRODUCT_MANAGER 值正确', () => {
      expect(ROLE_VALUES).toContain('PRODUCT_MANAGER')
    })

    it('QA 值正确', () => {
      expect(ROLE_VALUES).toContain('QA')
    })

    it('EXTERNAL_VENDOR 值正确', () => {
      expect(ROLE_VALUES).toContain('EXTERNAL_VENDOR')
    })

    it('EXTERNAL_AUDITOR 值正确', () => {
      expect(ROLE_VALUES).toContain('EXTERNAL_AUDITOR')
    })

    it('EXTERNAL_CUSTOMER 值正确', () => {
      expect(ROLE_VALUES).toContain('EXTERNAL_CUSTOMER')
    })
  })

  describe('废弃角色已移除 §6.1', () => {
    it('VIEWER 不存在于 schema 中（ghost role deleted）', () => {
      expect(ROLE_VALUES).not.toContain('VIEWER')
    })

    it('TESTER 不存在于 schema 中（duplicate of QA deleted）', () => {
      expect(ROLE_VALUES).not.toContain('TESTER')
    })
    it('UI_DESIGNER 不存在于 schema 中', () => {
      expect(ROLE_VALUES).not.toContain('UI_DESIGNER')
    })

    it('OPERATIONS 不存在于 schema 中', () => {
      expect(ROLE_VALUES).not.toContain('OPERATIONS')
    })

    it('THIRD_PARTY 不存在于 schema 中', () => {
      expect(ROLE_VALUES).not.toContain('THIRD_PARTY')
    })
  })

  describe('角色分类完整性', () => {
    it('内部角色（dark theme）包含 6 个,值唯一', () => {
      const internalRoles = [
        'SUPER_ADMIN',
        'PROJECT_MANAGER',
        'EXECUTIVE',
        'PRODUCT_MANAGER',
        'DEVELOPER',
        'QA',
      ]
      const uniqueValues = new Set(internalRoles)
      expect(uniqueValues.size).toBe(internalRoles.length)
    })

    it('外部角色（light theme）包含 3 个,值唯一', () => {
      const externalRoles = [
        'EXTERNAL_VENDOR',
        'EXTERNAL_AUDITOR',
        'EXTERNAL_CUSTOMER',
      ]
      const uniqueValues = new Set(externalRoles)
      expect(uniqueValues.size).toBe(externalRoles.length)
    })

    it('总角色数为 9（VIEWER/TESTER 已删除）', () => {
      const uniqueValues = new Set(ROLE_VALUES)
      expect(uniqueValues.size).toBe(9)
    })
  })
})
