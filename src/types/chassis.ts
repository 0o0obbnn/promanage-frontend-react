/**
 * Chassis 组件库公共类型
 * @see docs/05-design/specs/2026-05-22-multi-role-product-uiux-plan.md 附录 E §0
 */

import type { UserRole } from './global'

export type ThemeMode = 'dark' | 'light' | 'auto'

export type SidebarState = 'expanded' | 'collapsed'

export interface NavItem {
  key: string
  label: string
  icon?: string
  route?: string
  children?: NavItem[]
  badge?: number | string
  disabled?: boolean
  permissions?: string[] // Added for dynamic filtering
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
