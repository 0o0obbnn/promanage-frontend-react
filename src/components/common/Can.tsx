import React from 'react'
import { useAuthStore } from '@/stores/useAuthStore'
import { can } from '@/lib/permissions'

interface CanProps {
  /** 所需权限串(单个;多权限用 anyOf/allOf)。 */
  permission?: string
  /** OR 逻辑:拥有任一即通过。 */
  anyOf?: string[]
  /** AND 逻辑:须拥有全部。 */
  allOf?: string[]
  /** 权限不满足时的回退内容(默认渲染 null)。 */
  fallback?: React.ReactNode
  children: React.ReactNode
}

/**
 * 声明式操作级权限组件。
 * 走 lib/permissions 的 can(含 SUPER_ADMIN 旁路),与守卫/菜单共享判定点。
 *
 * 用法:
 *   <Can permission="testcase:delete"><Button>删除</Button></Can>
 *   <Can anyOf={['doc:read','doc:preview']}>...</Can>
 */
export const Can: React.FC<CanProps> = ({ permission, anyOf, allOf, fallback = null, children }) => {
  const userPerms = useAuthStore((s) => s.permissions)
  const userInfo = useAuthStore((s) => s.userInfo)
  const roleCodes = (userInfo?.roles ?? []).map((r) => r.roleCode)

  // 推导 required + any 语义
  let required: string[]
  let any: boolean
  if (permission) {
    required = [permission]
    any = true
  } else if (anyOf) {
    required = anyOf
    any = true
  } else if (allOf) {
    required = allOf
    any = false
  } else {
    // 未指定权限要求 = 不做权限控制(渲染 children)
    return <>{children}</>
  }

  const allowed = can(userPerms, required, any, roleCodes)
  return <>{allowed ? children : fallback}</>
}
