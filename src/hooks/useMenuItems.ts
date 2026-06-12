import { useMemo } from 'react'
import { useAuthStore } from '@/stores/useAuthStore'
import { SYSTEM_MENU_CONFIG } from '@/config/menuConfig'
import type { NavItem } from '@/types/chassis'

export function useMenuItems() {
  const permissions = useAuthStore((state) => state.permissions)

  const filteredMenuItems = useMemo<NavItem[]>(() => {
    return SYSTEM_MENU_CONFIG.filter((item) => {
      // If no permissions specified, allow access
      if (!item.permissions || item.permissions.length === 0) {
        return true
      }
      // Must possess every required permission string to see the item
      return item.permissions.every((perm) => permissions.includes(perm))
    })
  }, [permissions])

  return {
    filteredMenuItems,
  }
}

