/**
 * 用户管理 API
 */
import { get, post, put, del } from '../request'
import type { PageResult } from '@/types/global'

/**
 * 后端 UserStatus 枚举 @JsonValue 序列化值（UserResponse.status）
 */
export type UserStatusApi = 'ACTIVE' | 'DISABLED' | 'LOCKED'

/**
 * 用户接口
 */
export interface User {
  id: number
  username: string
  realName?: string
  email?: string
  avatar?: string
  phone?: string
  department?: string
  position?: string
  status?: UserStatusApi
  lastLoginTime?: string
  createdAt?: string
  updatedAt?: string
  roles?: { id: number; roleName?: string; roleCode?: string }[]
}

/**
 * 创建用户载荷（含密码，仅用于 POST 创建）。
 */
export interface UserCreate {
  username: string
  password: string
  realName?: string
  email?: string
  phone?: string
  department?: string
  position?: string
}

/**
 * 用户查询参数
 */
export interface UserQueryParams {
  page: number
  pageSize: number
  keyword?: string
  status?: string
  department?: string
}

/**
 * 获取用户列表
 */
export function getUserList(params?: UserQueryParams) {
  return get<PageResult<User>>('/api/v1/users', { params })
}

/**
 * 获取用户详情
 */
export function getUserDetail(id: number) {
  return get<User>(`/api/v1/users/${id}`)
}

/**
 * 创建用户
 */
export function createUser(data: UserCreate) {
  return post<User>('/api/v1/users', data)
}

/**
 * 更新用户
 */
export function updateUser(id: number, data: Partial<User>) {
  return put<User>(`/api/v1/users/${id}`, data)
}

/**
 * 删除用户
 */
export function deleteUser(id: number) {
  return del(`/api/v1/users/${id}`)
}

/**
 * 获取当前用户信息
 */
export function getCurrentUser() {
  return get<User>('/api/v1/users/current')
}

/**
 * 更新当前用户信息
 */
export function updateCurrentUser(data: Partial<User>) {
  return put<User>('/api/v1/users/current', data)
}

/**
 * 修改密码
 */
export function changePassword(data: { oldPassword: string; newPassword: string }) {
  return post('/api/v1/users/change-password', data)
}

/**
 * 重置密码
 */
export function resetPassword(userId: number) {
  return post(`/api/v1/users/${userId}/reset-password`)
}

/**
 * 搜索用户
 */
export function searchUsers(keyword: string) {
  return get<PageResult<User>>('/api/v1/users', {
    params: {
      page: 1,
      pageSize: 100,
      keyword
    }
  }).then(res => res.list || [])
}

/**
 * 给用户分配角色（替换用户所有角色）。
 * 后端: PUT /api/v1/users/{userId}/roles, body { roleIds }。
 */
export function assignRoles(userId: number, roleIds: number[]) {
  return put(`/api/v1/users/${userId}/roles`, { roleIds })
}
