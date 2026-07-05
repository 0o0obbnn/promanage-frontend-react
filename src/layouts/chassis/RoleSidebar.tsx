import React, { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useMenuItems } from '@/hooks/useMenuItems'
import type { SidebarState, NavItem } from '@/types/chassis'
import * as LucideIcons from 'lucide-react'
import { motion } from 'framer-motion'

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
}

export const RoleSidebar = ({
  state = 'expanded',
  activeKey,
  onToggle,
  onNavigate
}: RoleSidebarProps) => {
  const location = useLocation()
  const navigate = useNavigate()
  const { filteredMenuItems } = useMenuItems()
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const [isHoveredActive, setIsHoveredActive] = useState(false)

  // state === 'expanded' means Pinned
  // state === 'collapsed' means Auto-Hide / Overlay
  const isPinned = state === 'expanded'
  const isMenuTextVisible = isPinned || isHoveredActive

  const handleNav = (item: NavItem) => {
    if (onNavigate) {
      onNavigate(item)
    }
    if (item.route) {
      navigate(item.route)
    }
    // Close sidebar overlay after navigation
    if (!isPinned) {
      setIsHoveredActive(false)
    }
  }

  const togglePin = () => {
    onToggle(isPinned ? 'collapsed' : 'expanded')
  }

  // 分组数据源
  const workspaceItems = filteredMenuItems.filter(item => item.group === 'workspace' || !item.group)
  const adminItems = filteredMenuItems.filter(item => item.group === 'admin')

  // Framer Motion Variants for Sidebar Reveal
  const sidebarVariants = {
    hidden: {
      x: '-100%',
      transition: {
        type: 'spring',
        stiffness: 320,
        damping: 32,
        staggerChildren: 0.02,
        staggerDirection: -1
      }
    },
    visible: {
      x: 0,
      transition: {
        type: 'spring',
        stiffness: 260,
        damping: 26,
        staggerChildren: 0.04,
        delayChildren: 0.05
      }
    }
  }

  // Framer Motion Variants for Piano Key staggered reveal
  const itemVariants = {
    hidden: { x: -40, opacity: 0 },
    visible: {
      x: 0,
      opacity: 1,
      transition: {
        type: 'spring',
        stiffness: 350,
        damping: 22
      }
    }
  }

  // 单个项渲染函数
  const renderItem = (item: NavItem) => {
    const isActive = activeKey === item.key || location.pathname === item.route
    const isHovered = hoveredKey === item.key
    const IconComponent = getLucideIcon(item.icon)

    return (
      <motion.button
        key={item.key}
        variants={itemVariants}
        onClick={() => handleNav(item)}
        onMouseEnter={() => setHoveredKey(item.key)}
        whileHover={{
          x: 8,
          scale: 1.015,
          backgroundColor: 'rgba(24, 24, 27, 0.8)', // bg-zinc-900/80
          borderColor: 'rgba(99, 102, 241, 0.3)', // Indigo border glow
          transition: { type: 'spring', stiffness: 450, damping: 14 }
        }}
        whileTap={{
          scale: 0.96,
          x: 2,
          transition: { type: 'spring', stiffness: 500, damping: 25 }
        }}
        className={`group relative flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer text-sm transition-colors duration-150 w-full text-left border bg-transparent outline-none select-none ${
          isActive
            ? 'bg-zinc-900 text-zinc-100 font-medium border-zinc-800/40'
            : 'text-zinc-400 border-transparent hover:text-zinc-200'
        }`}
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
        {isMenuTextVisible && <span className="flex-1 truncate">{item.label}</span>}
        
        {/* Dynamic Badge or Keyboard Shortcut Hint */}
        {isMenuTextVisible && item.badge && !isHovered && (
          <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 bg-indigo-600 text-[10px] font-bold text-white rounded-full shrink-0">
            {item.badge}
          </span>
        )}
        {isMenuTextVisible && item.shortcut && isHovered && (
          <span className="text-[9px] font-mono text-zinc-400 bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-850 shrink-0 select-none animate-in fade-in duration-200">
            {item.shortcut}
          </span>
        )}
      </motion.button>
    )
  }

  return (
    <>
      {/* Screen Edge Hover Zone and Visual Indicator Indicator */}
      {!isPinned && (
        <div
          className="fixed left-0 top-14 bottom-0 w-3 z-40 group cursor-pointer flex items-center justify-center"
          onMouseEnter={() => setIsHoveredActive(true)}
          aria-label="展开侧边栏"
        >
          <div className="w-1 h-24 bg-zinc-800/40 rounded-full group-hover:bg-indigo-500/50 transition-colors duration-300" />
        </div>
      )}

      <motion.aside
        data-tour="sidebar"
        initial={isPinned ? "visible" : "hidden"}
        animate={isPinned ? "visible" : (isHoveredActive ? "visible" : "hidden")}
        variants={sidebarVariants}
        onMouseLeave={() => {
          if (!isPinned) {
            setIsHoveredActive(false)
            setHoveredKey(null)
          }
        }}
        className={`${
          isPinned 
            ? 'relative h-full w-[240px] border-r border-zinc-800/80 bg-zinc-950' 
            : 'fixed left-0 top-14 bottom-0 w-[240px] z-50 bg-zinc-950/95 backdrop-blur-md border-r border-zinc-800/80 shadow-2xl shadow-black/80'
        } flex flex-col shrink-0 overflow-hidden`}
      >
        <nav 
          className="flex flex-col gap-1 p-3 flex-1 overflow-y-auto" 
          aria-label="工作台侧边导航"
          onMouseLeave={() => setHoveredKey(null)}
        >
          {/* Group 1: Workspace */}
          {workspaceItems.length > 0 && (
            <div className="flex flex-col gap-1">
              {isMenuTextVisible && (
                <span className="text-[10px] text-zinc-400 uppercase tracking-[0.15em] font-semibold font-mono px-3 mb-1 mt-2 select-none">
                  Workspace
                </span>
              )}
              {workspaceItems.map(renderItem)}
            </div>
          )}

          {/* Group 2: Admin */}
          {adminItems.length > 0 && (
            <div className="flex flex-col gap-1">
              {!isMenuTextVisible ? (
                <div className="border-t border-zinc-900/60 my-2.5 mx-3" />
              ) : (
                <span className="text-[10px] text-zinc-400 uppercase tracking-[0.15em] font-semibold font-mono px-3 mb-1 mt-5 select-none">
                  Administration
                </span>
              )}
              {adminItems.map(renderItem)}
            </div>
          )}

          {/* Unified Pin Toggle at the bottom */}
          <div className="mt-auto pt-4">
            <motion.button
              variants={itemVariants}
              onClick={togglePin}
              onMouseEnter={() => setHoveredKey('pin-sidebar')}
              whileHover={{
                x: 8,
                scale: 1.015,
                backgroundColor: 'rgba(24, 24, 27, 0.8)',
                borderColor: 'rgba(99, 102, 241, 0.3)',
                transition: { type: 'spring', stiffness: 450, damping: 14 }
              }}
              whileTap={{
                scale: 0.96,
                x: 2,
                transition: { type: 'spring', stiffness: 500, damping: 25 }
              }}
              className="group relative flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer text-sm transition-colors duration-150 w-full text-left border bg-transparent outline-none select-none text-zinc-400 border-transparent hover:text-zinc-300"
              aria-label={isPinned ? '折叠侧边栏' : '展开侧边栏'}
              type="button"
            >
              <span className="flex items-center justify-center shrink-0 w-5 text-zinc-400 group-hover:text-zinc-300 transition-colors">
                {isPinned ? <LucideIcons.PinOff size={18} /> : <LucideIcons.Pin size={18} />}
              </span>
              {isMenuTextVisible && <span className="flex-1 truncate">{isPinned ? '取消固定' : '固定侧边栏'}</span>}
              {isMenuTextVisible && hoveredKey === 'pin-sidebar' && (
                <span className="text-[9px] font-mono text-zinc-400 bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-850 shrink-0 select-none animate-in fade-in duration-200">
                  Pin
                </span>
              )}
            </motion.button>
          </div>
        </nav>
      </motion.aside>
    </>
  )
}
export default RoleSidebar
