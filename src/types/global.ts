/**
 * 全局类型定义
 */

/**
 * UserRole 从 schemas/auth 唯一导入(canonical source)。
 * 此处 re-export 保持历史导入路径 `@/types/global` 向后兼容。
 * 画像轴:仅用于默认工作台视图,不参与 gating。
 */
export type { UserRole } from '@/schemas/auth'

/**
 * 用户角色信息
 */
export interface RoleInfo {
  id: number
  roleName: string
  roleCode: string
  description?: string
  sort?: number
  /** 角色状态（后端 RoleStatus 枚举 String） */
  status?: 'DISABLED' | 'ACTIVE'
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
  /** 用户状态（后端 UserStatus 枚举 String） */
  status: 'DISABLED' | 'ACTIVE' | 'LOCKED'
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
 * RFC 9457 Problem Details 错误响应（扩展）。
 *
 * 对齐 治理版API设计.md §三 / 后端 ProblemDetailFactory：
 * type/title/status/detail/instance 为 RFC 9457 标准字段；
 * code/traceId/errors 为 ProManage 扩展字段。
 */
export interface ProblemDetail {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  /** 扩展：ResultCode 内部码 */
  code?: number
  /** 扩展：链路追踪标识 */
  traceId?: string
  /** 扩展：422 语义校验失败的字段级错误列表 */
  errors?: Array<{ field: string; message: string }>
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
