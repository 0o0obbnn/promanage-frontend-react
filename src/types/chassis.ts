/**
 * Chassis 组件库公共类型
 * @see ../docs/history/vue-frontend/archive/合并来源/2026-06-18-设计规格/2026-05-22-multi-role-product-uiux-plan.md 附录 E §0
 */

import type { UserRole } from './global'
import type { FeatureKey } from '@/config/features'

export type ThemeMode = 'dark' | 'light' | 'auto'

export type SidebarState = 'expanded' | 'rail' | 'overlay'

export interface NavItem {
  key: string
  label: string
  icon?: string
  route?: string
  children?: NavItem[]
  badge?: number | string
  disabled?: boolean
  permissions?: string[]
  group?: 'collaboration' | 'quality' | 'communication' | 'admin'
  shortcut?: string
  /** feature flag:该菜单项仅在对应 flag 开启时显示。未实现页面挂此字段。 */
  featureFlag?: FeatureKey
  meta?: {
    roles?: UserRole[]
    auditTag?: string
  }
}

export interface CommandAction {
  id: string
  title: string
  group: 'navigation' | 'create' | 'role-preview' | 'search' | 'help'
  shortcut?: string
  icon?: string
  perform: () => void | Promise<void>
  visible?: (role: UserRole) => boolean
}

export interface BreadcrumbCrumb {
  label: string
  route?: string
}

export interface AuditEntry {
  traceId: string
  role: UserRole
  scope: string
  action: 'read' | 'write' | 'preview' | 'export'
  payloadHash?: string
  timestamp: string
  endpoint?: string
}
