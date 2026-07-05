import { useMemo } from 'react'
import { useAuthStore } from '@/stores/useAuthStore'
import { SYSTEM_MENU_CONFIG } from '@/config/menuConfig'
import { isFeatureEnabled } from '@/config/features'
import { can } from '@/lib/permissions'
import { getPrimaryRole } from '@/lib/role-adapter'
import type { UserRole } from '@/types/global'
import type { NavItem } from '@/types/chassis'
import { useNotificationUnreadCount } from '@/hooks/useNotification'

/**
 * 判定单个菜单项是否对当前用户可见。
 * 三层过滤：feature flag → 权限(OR) → 角色(meta.roles)。
 * SUPER_ADMIN 旁路所有过滤。
 *
 * 注意：children 也走同样过滤(递归),用于管理中心子菜单。
 */
function isItemVisible(
  item: NavItem,
  permissions: string[],
  roleCodes: string[],
  effectiveRole: UserRole | null
): boolean {
  // feature flag 关 = 隐藏(未实现页面)
  if (item.featureFlag && !isFeatureEnabled(item.featureFlag)) {
    return false
  }
  // 统一权限判定(OR 语义,含 SUPER_ADMIN 旁路)—— 与路由守卫共享 can
  if (item.permissions && item.permissions.length > 0) {
    if (!can(permissions, item.permissions, true, roleCodes)) {
      return false
    }
  }
  // 角色适配:meta.roles 驱动。未设 roles 的项对所有角色可见。
  // SUPER_ADMIN 旁路角色过滤。
  if (item.meta?.roles && item.meta.roles.length > 0) {
    if (
      effectiveRole !== 'SUPER_ADMIN' &&
      (effectiveRole === null || !item.meta.roles.includes(effectiveRole))
    ) {
      return false
    }
  }
  return true
}

/**
 * 递归过滤菜单项(含 children)。
 * 父项的可见性不依赖 children:即使所有 children 都被过滤掉,
 * 父项本身只要通过自己的 flag/permission/role 检查就可见。
 * 但如果父项无 route 且所有 children 都被过滤,则隐藏父项(空菜单无意义)。
 */
function filterItem(
  item: NavItem,
  permissions: string[],
  roleCodes: string[],
  effectiveRole: UserRole | null
): NavItem | null {
  if (!isItemVisible(item, permissions, roleCodes, effectiveRole)) {
    return null
  }
  // 递归过滤 children
  if (item.children && item.children.length > 0) {
    const visibleChildren = item.children
      .map((child) => filterItem(child, permissions, roleCodes, effectiveRole))
      .filter((c): c is NavItem => c !== null)
    // 父项无 route 且 children 全空 → 隐藏整个父项
    if (!item.route && visibleChildren.length === 0) {
      return null
    }
    return { ...item, children: visibleChildren }
  }
  return item
}

/**
 * 导航徽标数据 hook。
 * 目前只填充 notifications 的未读数;inbox 暂无专用计数端点,留空。
 * 返回 key → badge 的映射。
 */
export function useNavBadges(): Record<string, number | string> {
  const { data: unreadCountData } = useNotificationUnreadCount()
  const notificationTotal = unreadCountData?.total ?? 0
  return useMemo(() => {
    const badges: Record<string, number | string> = {}
    if (notificationTotal > 0) {
      badges['notifications'] = notificationTotal > 99 ? '99+' : notificationTotal
    }
    return badges
  }, [notificationTotal])
}

export function useMenuItems() {
  const permissions = useAuthStore((state) => state.permissions)
  const userInfo = useAuthStore((state) => state.userInfo)
  const badges = useNavBadges()

  const filteredMenuItems = useMemo<NavItem[]>(() => {
    const roleCodes = (userInfo?.roles ?? []).map((r) => r.roleCode)
    const effectiveRole = getPrimaryRole(userInfo)
    return SYSTEM_MENU_CONFIG
      .map((item) => filterItem(item, permissions, roleCodes, effectiveRole))
      .filter((item): item is NavItem => item !== null)
  }, [permissions, userInfo])

  // 用 badge 数据丰富菜单项(in-place 不修改原配置,返回新数组)
  const enrichedMenuItems = useMemo<NavItem[]>(() => {
    if (Object.keys(badges).length === 0) return filteredMenuItems
    return filteredMenuItems.map((item) => {
      const badge = badges[item.key]
      if (badge !== undefined) {
        return { ...item, badge }
      }
      // 也递归丰富 children
      if (item.children && item.children.length > 0) {
        let childChanged = false
        const newChildren = item.children.map((child) => {
          const childBadge = badges[child.key]
          if (childBadge !== undefined) {
            childChanged = true
            return { ...child, badge: childBadge }
          }
          return child
        })
        if (childChanged) {
          return { ...item, children: newChildren }
        }
      }
      return item
    })
  }, [filteredMenuItems, badges])

  return {
    filteredMenuItems: enrichedMenuItems,
  }
}
