/**
 * 管理台外壳（M3-05a）。
 *
 * 提供管理台二级导航 + <Outlet /> 子路由容器。整体 admin 入口的路由级
 * 权限守卫由 routes/index.tsx 的 RequirePermissions 把关（user:view / role:view
 * / org:view / audit:view 任一），本组件内部再做侧栏菜单的权限过滤。
 */
import { NavLink, Outlet } from 'react-router-dom'
import { Users, ShieldCheck, Building2, Sliders, ScrollText } from 'lucide-react'
import { useAuthStore } from '@/stores/useAuthStore'
import { can } from '@/lib/permissions'
import { useTranslation } from 'react-i18next'
import type { LucideIcon } from 'lucide-react'

interface AdminNavItem {
  to: string
  labelKey: string
  icon: LucideIcon
  permission: string
}

const ADMIN_NAV: AdminNavItem[] = [
  { to: '/admin/users', labelKey: 'navUsers', icon: Users, permission: 'user:view' },
  { to: '/admin/roles', labelKey: 'navRoles', icon: ShieldCheck, permission: 'role:view' },
  { to: '/admin/organizations', labelKey: 'navOrganizations', icon: Building2, permission: 'org:view' },
  { to: '/admin/policies', labelKey: 'navPolicies', icon: Sliders, permission: 'policy:view' },
  { to: '/admin/audit-logs', labelKey: 'navAuditLogs', icon: ScrollText, permission: 'audit:view' },
]

export function AdminLayout() {
  const { t } = useTranslation()
  const userPerms = useAuthStore((s) => s.permissions)
  const userInfo = useAuthStore((s) => s.userInfo)
  const roleCodes = (userInfo?.roles ?? []).map((r) => r.roleCode)

  const visibleNav = ADMIN_NAV.filter((item) => can(userPerms, [item.permission], true, roleCodes))

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-full">
      {/* 侧栏导航 */}
      <aside className="lg:w-56 shrink-0">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-zinc-800">
          <ShieldCheck size={16} className="text-indigo-400" />
          <h2 className="text-sm font-semibold text-zinc-100">{t('views.admin.layout.title')}</h2>
        </div>
        <nav className="flex flex-row lg:flex-col gap-1 p-2 overflow-x-auto">
          {visibleNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-indigo-600/15 text-indigo-300 border border-indigo-500/30'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                }`
              }
            >
              <item.icon size={14} />
              {t(`views.admin.layout.${item.labelKey}`)}
            </NavLink>
          ))}
          {visibleNav.length === 0 && (
            <div className="text-xs text-zinc-400 px-3 py-4">{t('views.admin.layout.noFeatures')}</div>
          )}
        </nav>
      </aside>

      {/* 子页面容器 */}
      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
    </div>
  )
}
