/**
 * Zod schemas for auth types — boundary validation.
 *
 * 前端 UserRole 的唯一来源(canonical source)。
 * 所有消费者应从本文件导入 UserRole;types/global.ts 仅 re-export 保持兼容。
 * Only roles with a real UI surface + permission mapping.
 * Deleted: VIEWER (ghost), TESTER (duplicate of QA).
 * Backend roleCode ("ROLE_*") is normalized to this set by lib/role-adapter.ts.
 * 画像轴:仅用于"默认工作台视图",不参与权限 gating(gating 走 permission 串)。
 */
import { z } from 'zod'

export const UserRoleSchema = z.enum([
  'SUPER_ADMIN',
  'PROJECT_MANAGER',
  'EXECUTIVE',
  'PRODUCT_MANAGER',
  'DEVELOPER',
  'QA',
  'EXTERNAL_VENDOR',
  'EXTERNAL_AUDITOR',
  'EXTERNAL_CUSTOMER',
])

export type UserRole = z.infer<typeof UserRoleSchema>

export const RoleInfoSchema = z.object({
  id: z.number(),
  roleName: z.string(),
  roleCode: z.string(),
  description: z.string().optional(),
  sort: z.number().optional(),
  status: z.union([z.enum(['DISABLED', 'ACTIVE']), z.number()]).optional(), // RoleStatus @JsonValue 字符串，保留 number 兼容旧数据
  createTime: z.string().optional(),
  updateTime: z.string().optional(),
})

export type RoleInfo = z.infer<typeof RoleInfoSchema>

export const UserInfoSchema = z.object({
  id: z.number(),
  username: z.string(),
  name: z.string().optional(),
  email: z.string(),
  phone: z.string().optional(),
  realName: z.string().optional(),
  avatar: z.string().optional(),
  status: z.union([z.enum(['DISABLED', 'ACTIVE', 'LOCKED']), z.number()]), // UserStatus @JsonValue 字符串（UserStatus.java @JsonValue apiValue），保留 number 兼容旧数据
  bio: z.string().optional(),
  department: z.string().optional(),
  position: z.string().optional(),
  lastLoginTime: z.string().optional(),
  lastLoginIp: z.string().optional(),
  createTime: z.string(),
  updateTime: z.string(),
  roles: z.array(RoleInfoSchema),
})

export type UserInfo = z.infer<typeof UserInfoSchema>

export const LoginResponseSchema = z.object({
  token: z.string(),
  refreshToken: z.string(),
  tokenType: z.string(),
  expiresIn: z.number(),
  userInfo: UserInfoSchema,
})

export type LoginResponse = z.infer<typeof LoginResponseSchema>
