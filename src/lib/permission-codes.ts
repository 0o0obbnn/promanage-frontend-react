/**
 * 权限码注册表（单一真实源）。
 *
 * 与后端 tb_permission 表的 permission_code 列严格对齐。
 * 后端 migration: V2.0.21 (34 原有) + V2.0.25 (13 新增) = 47 个权限码。
 *
 * 使用方式：
 *   import { PERM } from '@/lib/permission-codes'
 *   <Can permission={PERM.TASK_DELETE}><Button>删除</Button></Can>
 *   can(permissions, [PERM.TASK_UPDATE], true, roleCodes)
 *
 * 新增权限码时：
 *   1. 后端先加 migration（INSERT tb_permission）
 *   2. 本文件同步加常量
 *   3. 更新 PermissionCode 联合类型（自动推导）
 */
export const PERM = {
  // 用户域 (7)
  USER_LIST: 'user:list',
  USER_VIEW: 'user:view',
  USER_CREATE: 'user:create',
  USER_UPDATE: 'user:update',
  USER_DELETE: 'user:delete',
  USER_RESET_PASSWORD: 'user:reset-password',
  USER_ASSIGN_ROLE: 'user:assign-role',

  // 权限域 (5)
  PERMISSION_VIEW: 'permission:view',
  PERMISSION_CREATE: 'permission:create',
  PERMISSION_EDIT: 'permission:edit',
  PERMISSION_DELETE: 'permission:delete',
  PERMISSION_ASSIGN: 'permission:assign',

  // 组织域 (4)
  ORG_VIEW: 'org:view',
  ORG_CREATE: 'org:create',
  ORG_UPDATE: 'org:update',
  ORG_DELETE: 'org:delete',

  // 项目域 (4)
  PROJECT_VIEW: 'project:view',
  PROJECT_CREATE: 'project:create',
  PROJECT_UPDATE: 'project:update',
  PROJECT_DELETE: 'project:delete',

  // 任务域 (4) — V2.0.25 新增
  TASK_VIEW: 'task:view',
  TASK_CREATE: 'task:create',
  TASK_UPDATE: 'task:update',
  TASK_DELETE: 'task:delete',

  // 文档域 (4) — V2.0.25 新增
  DOCUMENT_VIEW: 'document:view',
  DOCUMENT_CREATE: 'document:create',
  DOCUMENT_UPDATE: 'document:update',
  DOCUMENT_DELETE: 'document:delete',

  // 变更域 (4)
  CHANGE_VIEW: 'change:view',
  CHANGE_CREATE: 'change:create',
  CHANGE_UPDATE: 'change:update',
  CHANGE_APPROVE: 'change:approve',

  // 测试用例域 (5)
  TESTCASE_VIEW: 'testcase:view',
  TESTCASE_CREATE: 'testcase:create',
  TESTCASE_UPDATE: 'testcase:update',
  TESTCASE_DELETE: 'testcase:delete',
  TESTCASE_EXECUTE: 'testcase:execute',

  // 测试域 (1) — V2.0.25 新增
  TEST_VIEW: 'test:view',

  // 角色域 (2) — V2.0.25 新增
  ROLE_VIEW: 'role:view',
  ROLE_UPDATE: 'role:update',

  // 策略域 (2) — V2.0.25 新增
  POLICY_VIEW: 'policy:view',
  POLICY_UPDATE: 'policy:update',

  // 审计域 (1) — V2.0.25 新增
  AUDIT_VIEW: 'audit:view',

  // 通知域 (4)
  NOTIFICATION_VIEW: 'notification:view',
  NOTIFICATION_UPDATE: 'notification:update',
  NOTIFICATION_DELETE: 'notification:delete',
  NOTIFICATION_SEND: 'notification:send',

  // 其他
  SEARCH_READ: 'search:read',
  TAG_VIEW: 'tag:view',
} as const

/** 所有合法权限码的联合类型。 */
export type PermissionCode = (typeof PERM)[keyof typeof PERM]

/** 全部权限码列表（用于验证/遍历）。 */
export const ALL_PERMISSION_CODES: readonly string[] = Object.values(PERM)

/**
 * 验证权限码是否在后端注册表中存在。
 * 用于开发期捕获前后端不一致的权限码引用。
 */
export function isValidPermissionCode(code: string): boolean {
  return ALL_PERMISSION_CODES.includes(code)
}
