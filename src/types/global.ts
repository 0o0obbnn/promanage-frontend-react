/**
 * 全局类型定义
 */

/**
 * 用户角色枚举
 *
 * Only roles with a real UI surface + permission mapping.
 * Deleted: VIEWER (ghost role), TESTER (duplicate of QA).
 * For Zod-validated version, see schemas/auth.ts.
 * For role normalization (backend roleCode → this set), see lib/role-adapter.ts.
 */
export const UserRole = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  PROJECT_MANAGER: 'PROJECT_MANAGER',
  EXECUTIVE: 'EXECUTIVE',
  PRODUCT_MANAGER: 'PRODUCT_MANAGER',
  DEVELOPER: 'DEVELOPER',
  QA: 'QA',
  EXTERNAL_VENDOR: 'EXTERNAL_VENDOR',
  EXTERNAL_AUDITOR: 'EXTERNAL_AUDITOR',
  EXTERNAL_CUSTOMER: 'EXTERNAL_CUSTOMER',
} as const

export type UserRole = typeof UserRole[keyof typeof UserRole]

/**
 * 用户角色信息
 */
export interface RoleInfo {
  id: number
  roleName: string
  roleCode: string
  description?: string
  sort?: number
  status?: number
  createTime?: string
  updateTime?: string
}

/**
 * 用户信息接口
 */
export interface UserInfo {
  id: number
  username: string
  name?: string
  email: string
  phone?: string
  realName?: string
  avatar?: string
  status: number
  bio?: string
  department?: string
  position?: string
  lastLoginTime?: string
  lastLoginIp?: string
  createTime: string
  updateTime: string
  roles: RoleInfo[]
}

/**
 * 登录请求参数
 */
export interface LoginRequest {
  email: string // 邮箱
  password: string
  rememberMe?: boolean // 记住我
}

/**
 * 登录响应数据
 */
export interface LoginResponse {
  token: string
  refreshToken: string
  tokenType: string
  expiresIn: number
  userInfo: UserInfo
}

/**
 * API 响应包装器
 */
export interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
  timestamp: number
}

/**
 * 分页参数
 */
export interface PaginationParams {
  page: number
  pageSize: number
  sort?: string
  order?: 'asc' | 'desc'
}

/**
 * 分页响应数据
 */
export interface PageResult<T = unknown> {
  list: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

/**
 * 项目状态
 */
export enum ProjectStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  ARCHIVED = 'ARCHIVED'
}

/**
 * 项目信息
 */
export interface ProjectInfo {
  id: number
  name: string
  description: string
  status: ProjectStatus
  ownerId: number
  ownerName: string
  memberCount: number
  createdAt: string
  updatedAt: string
}

/**
 * 菜单项配置
 */
export interface MenuItem {
  key: string
  label: string
  icon?: string
  path?: string
  children?: MenuItem[]
  badge?: number
  permissions?: string[]
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

export {}
