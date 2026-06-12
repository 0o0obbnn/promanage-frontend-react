import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useMenuItems } from '@/hooks/useMenuItems'
import type { SidebarState, NavItem } from '@/types/chassis'
import * as LucideIcons from 'lucide-react'

// Custom Lucide icon mapping to replace AntD Outlined icons
function getLucideIcon(iconName?: string): React.ComponentType<{ size?: number; className?: string }> {
  if (!iconName) return LucideIcons.HelpCircle

  const map: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
    DashboardOutlined: LucideIcons.LayoutDashboard,
    FolderOutlined: LucideIcons.Folder,
    CheckSquareOutlined: LucideIcons.CheckSquare,
    BugOutlined: LucideIcons.Bug,
    FileTextOutlined: LucideIcons.FileText,
    SwapOutlined: LucideIcons.ArrowLeftRight,
    ProjectOutlined: LucideIcons.Milestone,
    MessageOutlined: LucideIcons.MessageSquare,
    RadarChartOutlined: LucideIcons.TrendingUp,
    AlertOutlined: LucideIcons.AlertTriangle,
    BriefingOutlined: LucideIcons.FileSpreadsheet,
    AuditOutlined: LucideIcons.FileCheck,
    GitPullRequestOutlined: LucideIcons.GitPullRequest,
    RobotOutlined: LucideIcons.Bot,
    ExperimentOutlined: LucideIcons.FlaskConical,
    RocketOutlined: LucideIcons.Rocket,
    ClockCircleOutlined: LucideIcons.Clock,
    TeamOutlined: LucideIcons.Users,
    SafetyCertificateOutlined: LucideIcons.ShieldCheck,
    SettingOutlined: LucideIcons.Settings,
  }

  return map[iconName] || LucideIcons.HelpCircle
}

interface RoleSidebarProps {
  role: string
  state?: SidebarState
  activeKey?: string
  onToggle: (state: SidebarState) => void
  onNavigate?: (item: NavItem) => void
  children?: React.ReactNode
}

export const RoleSidebar = ({
  state = 'expanded',
  activeKey,
  onToggle,
  onNavigate,
  children
}: RoleSidebarProps) => {
  const location = useLocation()
  const navigate = useNavigate()
  const { filteredMenuItems } = useMenuItems()

  const isCollapsed = state === 'collapsed'

  const handleNav = (item: NavItem) => {
    if (onNavigate) {
      onNavigate(item)
    }
    if (item.route) {
      navigate(item.route)
    }
  }

  const toggle = () => {
    onToggle(isCollapsed ? 'expanded' : 'collapsed')
  }

  return (
    <aside
      className={`flex flex-col h-full bg-zinc-950 border-r border-zinc-800/80 transition-all duration-300 ease-in-out shrink-0 ${
        isCollapsed ? 'w-[72px]' : 'w-[240px]'
      }`}
    >
      <nav className="flex flex-col gap-1 p-3 flex-1 overflow-y-auto" aria-label="工作台侧边导航">
        {filteredMenuItems.map((item) => {
          const isActive = activeKey === item.key || location.pathname === item.route
          const IconComponent = getLucideIcon(item.icon)

          return (
            <button
              key={item.key}
              onClick={() => handleNav(item)}
              className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer text-sm transition-all duration-150 w-full text-left border-none bg-transparent ${
                isActive
                  ? 'bg-zinc-900 text-zinc-100 font-medium'
                  : 'text-zinc-400 hover:bg-zinc-900/50 hover:text-zinc-200'
              }`}
              title={isCollapsed ? item.label : undefined}
              type="button"
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-indigo-500 rounded-r shadow-lg shadow-indigo-500/50" />
              )}
              <span className={`flex items-center justify-center shrink-0 w-5 transition-transform duration-150 ${
                isActive ? 'text-indigo-400' : 'text-zinc-400 group-hover:text-zinc-300'
              }`}>
                <IconComponent size={18} />
              </span>
              {!isCollapsed && <span className="flex-1 truncate">{item.label}</span>}
              {!isCollapsed && item.badge && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 bg-indigo-600 text-[10px] font-bold text-white rounded-full">
                  {item.badge}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      <div className="flex items-center gap-2 p-3 border-t border-zinc-800/80">
        <button
          onClick={toggle}
          className="flex items-center justify-center w-8 h-8 rounded-md text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200 transition-all cursor-pointer border-none bg-transparent"
          aria-label={isCollapsed ? '展开侧边栏' : '折叠侧边栏'}
          type="button"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
            style={{ transform: isCollapsed ? 'rotate(180deg)' : 'none', transition: 'transform 200ms' }}
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        {children}
      </div>
    </aside>
  )
}
export default RoleSidebar
