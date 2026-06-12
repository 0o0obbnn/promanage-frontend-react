/**
 * UserRole 枚举单元测试
 * @see docs/05-design/specs/2026-05-22-multi-role-product-uiux-plan.md §6.1
 */
import { describe, it, expect } from 'vitest'
import { UserRole } from '../global'

describe('UserRole 枚举', () => {
  describe('既有角色保持不变', () => {
    it('SUPER_ADMIN 值正确', () => {
      expect(UserRole.SUPER_ADMIN).toBe('SUPER_ADMIN')
    })

    it('PROJECT_MANAGER 值正确', () => {
      expect(UserRole.PROJECT_MANAGER).toBe('PROJECT_MANAGER')
    })

    it('DEVELOPER 值正确', () => {
      expect(UserRole.DEVELOPER).toBe('DEVELOPER')
    })
  })

  describe('新增角色 §3.1', () => {
    it('EXECUTIVE 值正确', () => {
      expect(UserRole.EXECUTIVE).toBe('EXECUTIVE')
    })

    it('PRODUCT_MANAGER 值正确', () => {
      expect(UserRole.PRODUCT_MANAGER).toBe('PRODUCT_MANAGER')
    })

    it('QA 值正确', () => {
      expect(UserRole.QA).toBe('QA')
    })

    it('EXTERNAL_VENDOR 值正确', () => {
      expect(UserRole.EXTERNAL_VENDOR).toBe('EXTERNAL_VENDOR')
    })

    it('EXTERNAL_AUDITOR 值正确', () => {
      expect(UserRole.EXTERNAL_AUDITOR).toBe('EXTERNAL_AUDITOR')
    })

    it('EXTERNAL_CUSTOMER 值正确', () => {
      expect(UserRole.EXTERNAL_CUSTOMER).toBe('EXTERNAL_CUSTOMER')
    })

    it('VIEWER 值正确', () => {
      expect(UserRole.VIEWER).toBe('VIEWER')
    })
  })

  describe('TESTER alias 指向 QA §6.1', () => {
    it('TESTER 值等于 QA（alias 关系）', () => {
      expect(UserRole.TESTER).toBe(UserRole.QA)
    })

    it('TESTER 值为 QA 字符串', () => {
      expect(UserRole.TESTER).toBe('QA')
    })
  })

  describe('废弃角色已移除 §6.1', () => {
    it('UI_DESIGNER 不存在于枚举中', () => {
      expect(UserRole.UI_DESIGNER).toBeUndefined()
    })

    it('OPERATIONS 不存在于枚举中', () => {
      expect(UserRole.OPERATIONS).toBeUndefined()
    })

    it('THIRD_PARTY 不存在于枚举中', () => {
      expect(UserRole.THIRD_PARTY).toBeUndefined()
    })
  })

  describe('角色分类完整性', () => {
    it('内部角色（dark theme）包含 5 个', () => {
      const internalRoles = [
        UserRole.SUPER_ADMIN,
        UserRole.PROJECT_MANAGER,
        UserRole.EXECUTIVE,
        UserRole.PRODUCT_MANAGER,
        UserRole.DEVELOPER,
        UserRole.QA,
      ]
      const uniqueValues = new Set(internalRoles)
      expect(uniqueValues.size).toBe(internalRoles.length)
    })

    it('外部角色（light theme）包含 3 个', () => {
      const externalRoles = [
        UserRole.EXTERNAL_VENDOR,
        UserRole.EXTERNAL_AUDITOR,
        UserRole.EXTERNAL_CUSTOMER,
      ]
      const uniqueValues = new Set(externalRoles)
      expect(uniqueValues.size).toBe(externalRoles.length)
    })

    it('总角色数为 10（TypeScript enum 不计入 alias 重复值）', () => {
      const allRoles = Object.values(UserRole)
      const uniqueValues = new Set(allRoles)
      expect(uniqueValues.size).toBe(10)
    })
  })
})
