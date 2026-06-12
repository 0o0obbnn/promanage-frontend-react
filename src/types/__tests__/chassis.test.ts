/**
 * chassis 类型单元测试
 * @see docs/05-design/specs/2026-05-22-multi-role-product-uiux-plan.md 附录 E §0
 */
import { describe, it, expect } from 'vitest'
import type {
  ThemeMode,
  SidebarState,
  NavItem,
  CommandAction,
  BreadcrumbCrumb,
  AuditEntry,
} from '../chassis'
import { UserRole } from '../global'

describe('chassis 类型', () => {
  describe('ThemeMode', () => {
    it('接受 dark', () => {
      const theme: ThemeMode = 'dark'
      expect(theme).toBe('dark')
    })

    it('接受 light', () => {
      const theme: ThemeMode = 'light'
      expect(theme).toBe('light')
    })

    it('接受 auto', () => {
      const theme: ThemeMode = 'auto'
      expect(theme).toBe('auto')
    })
  })

  describe('SidebarState', () => {
    it('接受 expanded', () => {
      const state: SidebarState = 'expanded'
      expect(state).toBe('expanded')
    })

    it('接受 collapsed', () => {
      const state: SidebarState = 'collapsed'
      expect(state).toBe('collapsed')
    })
  })

  describe('NavItem', () => {
    it('包含必需字段', () => {
      const item: NavItem = {
        key: 'test',
        label: '测试',
      }
      expect(item.key).toBe('test')
      expect(item.label).toBe('测试')
    })

    it('包含可选字段', () => {
      const item: NavItem = {
        key: 'test',
        label: '测试',
        icon: 'SettingOutlined',
        route: '/test',
        badge: 5,
        disabled: false,
      }
      expect(item.icon).toBe('SettingOutlined')
      expect(item.route).toBe('/test')
      expect(item.badge).toBe(5)
    })

    it('包含嵌套 children', () => {
      const item: NavItem = {
        key: 'parent',
        label: '父级',
        children: [
          { key: 'child', label: '子级', route: '/child' },
        ],
      }
      expect(item.children).toHaveLength(1)
      expect(item.children![0].key).toBe('child')
    })

    it('包含 meta with roles', () => {
      const item: NavItem = {
        key: 'exec',
        label: 'Exec',
        meta: {
          roles: [UserRole.EXECUTIVE],
          auditTag: 'exec.dashboard',
        },
      }
      expect(item.meta?.roles).toContain(UserRole.EXECUTIVE)
      expect(item.meta?.auditTag).toBe('exec.dashboard')
    })
  })

  describe('CommandAction', () => {
    it('包含必需字段', () => {
      const action: CommandAction = {
        id: 'nav.dashboard',
        title: '跳工作台',
        group: 'navigation',
        perform: () => {},
      }
      expect(action.id).toBe('nav.dashboard')
      expect(action.group).toBe('navigation')
    })

    it('包含可选字段', () => {
      const action: CommandAction = {
        id: 'nav.projects',
        title: '跳项目',
        group: 'navigation',
        shortcut: 'g p',
        icon: 'AppstoreOutlined',
        perform: () => {},
        visible: (role) => role !== UserRole.EXTERNAL_CUSTOMER,
      }
      expect(action.shortcut).toBe('g p')
      expect(action.visible!(UserRole.DEVELOPER)).toBe(true)
    })

    it('perform 可以返回 Promise', async () => {
      const action: CommandAction = {
        id: 'async.action',
        title: '异步操作',
        group: 'create',
        perform: async () => {
          await new Promise((r) => setTimeout(r, 10))
        },
      }
      const result = action.perform()
      expect(result).toBeInstanceOf(Promise)
    })
  })

  describe('BreadcrumbCrumb', () => {
    it('包含必需字段', () => {
      const crumb: BreadcrumbCrumb = { label: '首页' }
      expect(crumb.label).toBe('首页')
    })

    it('包含可选 route', () => {
      const crumb: BreadcrumbCrumb = { label: '项目A', route: '/projects/1' }
      expect(crumb.route).toBe('/projects/1')
    })
  })

  describe('AuditEntry', () => {
    it('包含必需字段', () => {
      const entry: AuditEntry = {
        traceId: '123e4567-e89b-12d3-a456-426614174000',
        role: UserRole.EXECUTIVE,
        scope: 'risk-approval',
        action: 'write',
        timestamp: '2026-05-22T10:00:00.000Z',
      }
      expect(entry.role).toBe(UserRole.EXECUTIVE)
      expect(entry.action).toBe('write')
    })

    it('包含可选字段', () => {
      const entry: AuditEntry = {
        traceId: '123e4567-e89b-12d3-a456-426614174000',
        role: UserRole.QA,
        scope: 'test-matrix',
        action: 'read',
        timestamp: '2026-05-22T10:00:00.000Z',
        payloadHash: 'sha256:abc123',
        endpoint: '/api/tests/run',
      }
      expect(entry.payloadHash).toBe('sha256:abc123')
      expect(entry.endpoint).toBe('/api/tests/run')
    })
  })
})
