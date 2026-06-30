import { useMemo } from 'react'
import { useAuthStore } from '@/stores/useAuthStore'
import { SYSTEM_MENU_CONFIG } from '@/config/menuConfig'
import { isFeatureEnabled } from '@/config/features'
import { can } from '@/lib/permissions'
import type { NavItem } from '@/types/chassis'

export function useMenuItems() {
  const permissions = useAuthStore((state) => state.permissions)
  const userInfo = useAuthStore((state) => state.userInfo)

  const filteredMenuItems = useMemo<NavItem[]>(() => {
    const roleCodes = (userInfo?.roles ?? []).map((r) => r.roleCode)
    return SYSTEM_MENU_CONFIG.filter((item) => {
      // feature flag 关 = 隐藏(未实现页面)
      if (item.featureFlag && !isFeatureEnabled(item.featureFlag)) {
        return false
      }
      // 统一权限判定(OR 语义,含 SUPER_ADMIN 旁路)—— 与路由守卫共享 can
      if (!item.permissions || item.permissions.length === 0) {
        return true
      }
      return can(permissions, item.permissions, true, roleCodes)
    })
  }, [permissions, userInfo])

  return {
    filteredMenuItems,
  }
}

