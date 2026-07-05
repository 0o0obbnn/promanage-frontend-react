import React, { useState, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useMenuItems } from '@/hooks/useMenuItems'
import { ADMIN_SUBMENU_OPEN_KEY } from '@/config/menuConfig'
import type { SidebarState, NavItem } from '@/types/chassis'
import * as LucideIcons from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

type NavGroup = 'collaboration' | 'quality' | 'communication' | 'admin'

const GROUP_ORDER: NavGroup[] = ['collaboration', 'quality', 'communication', 'admin']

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
    // ── 新增 icon 映射(深度重构)──
    InboxOutlined: LucideIcons.Inbox,
    RssOutlined: LucideIcons.Rss,
    BellOutlined: LucideIcons.Bell,
    ClusterOutlined: LucideIcons.Network,
    FileProtectOutlined: LucideIcons.ShieldCheck,
    FileSearchOutlined: LucideIcons.FileSearch,
    ToolOutlined: LucideIcons.Wrench,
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
  const { t } = useTranslation()
  const { filteredMenuItems } = useMenuItems()
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const [isHoveredActive, setIsHoveredActive] = useState(false)
  const [railHoverKey, setRailHoverKey] = useState<string | null>(null)

  // ── 三态语义 ──
  // expanded = 固定全宽(240px)  rail = 固定图标栏(56px)  overlay = 自动隐藏滑出
  const isExpanded = state === 'expanded'
  const isRail = state === 'rail'
  const isOverlay = state === 'overlay'
  // overlay 态下,鼠标移到屏幕边缘才展开
  const isMenuTextVisible = isExpanded || (isOverlay && isHoveredActive)

  // ── 管理中心子菜单展开状态(localStorage 持久化)──
  const [adminOpen, setAdminOpen] = useState<boolean>(() => {
    return localStorage.getItem(ADMIN_SUBMENU_OPEN_KEY) !== 'false'
  })
  const toggleAdmin = () => {
    setAdminOpen((prev) => {
      const next = !prev
      localStorage.setItem(ADMIN_SUBMENU_OPEN_KEY, String(next))
      return next
    })
  }

  // ── i18n 标签(回退到 menuConfig 的 label)──
  const getLabel = (item: NavItem) => t(`nav.items.${item.key}`, { defaultValue: item.label })
  const getGroupLabel = (group: NavGroup) =>
    t(`nav.groups.${group}`, { defaultValue: group.charAt(0).toUpperCase() + group.slice(1) })

  const handleNav = (item: NavItem) => {
    if (onNavigate) {
      onNavigate(item)
    }
    if (item.route) {
      navigate(item.route)
    }
    // overlay 态导航后自动收起
    if (isOverlay) {
      setIsHoveredActive(false)
    }
    // rail 态清理 tooltip
    if (isRail) {
      setRailHoverKey(null)
    }
  }

  // ── 底部 toggle:expanded ↔ rail ──
  const toggleRail = () => {
    onToggle(isExpanded ? 'rail' : 'expanded')
  }

  // ── 分组数据(4 组语义化)──
  const groupedItems = useMemo(() => {
    const groups: Record<NavGroup, NavItem[]> = {
      collaboration: [],
      quality: [],
      communication: [],
      admin: [],
    }
    for (const item of filteredMenuItems) {
      const g = item.group ?? 'collaboration'
      if (groups[g]) {
        groups[g].push(item)
      }
    }
    return groups
  }, [filteredMenuItems])

  // ── 路由前缀匹配的 active 判定 ──
  const isActive = (item: NavItem): boolean => {
    if (activeKey === item.key) return true
    if (item.route) {
      if (location.pathname === item.route) return true
      // 前缀匹配,但 /dashboard 子路由太多,不做前缀匹配
      if (item.route !== '/dashboard' && location.pathname.startsWith(item.route + '/')) {
        return true
      }
    }
    // 父项 active:任一 child active 则父项 active
    if (item.children) {
      return item.children.some((child) => isActive(child))
    }
    return false
  }

  // ── 单个项渲染(无 children 的叶子项)──
  const renderLeafItem = (item: NavItem, indented = false) => {
    const active = isActive(item)
    const isHovered = hoveredKey === item.key
    const IconComponent = getLucideIcon(item.icon)
    const label = getLabel(item)

    // rail 态:图标居中 + 右侧 tooltip
    if (isRail) {
      return (
        <div
          key={item.key}
          className="relative"
          onMouseEnter={() => setRailHoverKey(item.key)}
          onMouseLeave={() => setRailHoverKey(null)}
        >
          <motion.button
            onClick={() => handleNav(item)}
            whileHover={{ backgroundColor: 'rgba(63, 63, 70, 0.3)' }}
            whileTap={{ scale: 0.96 }}
            className={`group relative flex items-center justify-center w-10 h-10 mx-auto rounded-md cursor-pointer transition-colors duration-150 border ${
              active
                ? 'bg-indigo-500/10 text-zinc-100 border-transparent'
                : 'text-zinc-400 border-transparent hover:bg-zinc-800/50 hover:text-zinc-200'
            }`}
            type="button"
            aria-label={label}
          >
            {active && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-indigo-400 rounded-r" />
            )}
            <IconComponent size={18} className={active ? 'text-indigo-300' : ''} />
            {item.badge !== undefined && item.badge !== 0 && (
              <span className="absolute top-1 right-1 inline-flex items-center justify-center min-w-[16px] h-[16px] px-1 bg-indigo-600 text-[9px] font-bold text-white rounded-full">
                {item.badge}
              </span>
            )}
          </motion.button>
          {/* rail 态 tooltip(右侧浮出)*/}
          {railHoverKey === item.key && (
            <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 z-50 px-2 py-1 rounded-md bg-zinc-900 border border-zinc-700 text-xs text-zinc-100 whitespace-nowrap shadow-xl pointer-events-none">
              {label}
            </div>
          )}
        </div>
      )
    }

    // expanded / overlay 态:完整渲染
    return (
      <motion.button
        key={item.key}
        onClick={() => handleNav(item)}
        onMouseEnter={() => setHoveredKey(item.key)}
        onMouseLeave={() => setHoveredKey(null)}
        whileHover={{ backgroundColor: 'rgba(63, 63, 70, 0.3)' }}
        whileTap={{ scale: 0.98 }}
        className={`group relative flex items-center gap-2.5 ${indented ? 'pl-9 pr-3' : 'px-3'} py-1.5 rounded-md cursor-pointer text-sm transition-colors duration-150 w-full text-left border outline-none select-none ${
          active
            ? 'bg-indigo-500/10 text-zinc-100 font-medium border-transparent'
            : 'text-zinc-400 border-transparent hover:bg-zinc-800/50 hover:text-zinc-200'
        }`}
        type="button"
      >
        {active && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-indigo-400 rounded-r" />
        )}
        <span
          className={`flex items-center justify-center shrink-0 w-5 transition-colors duration-150 ${
            active ? 'text-indigo-300' : 'text-zinc-400 group-hover:text-zinc-300'
          }`}
        >
          <IconComponent size={16} />
        </span>
        {isMenuTextVisible && <span className="flex-1 truncate">{label}</span>}

        {/* 动态徽标 */}
        {isMenuTextVisible && item.badge !== undefined && item.badge !== 0 && !isHovered && (
          <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 bg-indigo-600 text-[10px] font-bold text-white rounded-full shrink-0">
            {item.badge}
          </span>
        )}
        {/* 快捷键提示(悬停时)*/}
        {isMenuTextVisible && item.shortcut && isHovered && (
          <span className="text-[9px] font-mono text-zinc-400 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800 shrink-0 select-none">
            {item.shortcut}
          </span>
        )}
      </motion.button>
    )
  }

  // ── 管理中心父项(有 children 的可折叠项)──
  const renderAdminParent = (item: NavItem) => {
    const active = isActive(item)
    const IconComponent = getLucideIcon(item.icon)
    const label = getLabel(item)
    const visibleChildren = item.children ?? []

    // rail 态:父图标 + hover popover 展开子菜单
    if (isRail) {
      return (
        <div
          key={item.key}
          className="relative"
          onMouseEnter={() => setRailHoverKey(item.key)}
          onMouseLeave={() => setRailHoverKey(null)}
        >
          <motion.button
            onClick={() => handleNav(item)}
            whileHover={{ backgroundColor: 'rgba(63, 63, 70, 0.3)' }}
            whileTap={{ scale: 0.96 }}
            className={`group relative flex items-center justify-center w-10 h-10 mx-auto rounded-md cursor-pointer transition-colors duration-150 border ${
              active
                ? 'bg-indigo-500/10 text-zinc-100 border-transparent'
                : 'text-zinc-400 border-transparent hover:bg-zinc-800/50 hover:text-zinc-200'
            }`}
            type="button"
            aria-label={label}
          >
            {active && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-indigo-400 rounded-r" />
            )}
            <IconComponent size={18} className={active ? 'text-indigo-300' : ''} />
          </motion.button>
          {/* rail 态 popover:右侧浮出 children 列表 */}
          {railHoverKey === item.key && (
            <div className="absolute left-full ml-2 top-0 z-50 min-w-[180px] py-1.5 rounded-md bg-zinc-900 border border-zinc-700 shadow-xl">
              <div className="px-3 py-1 text-[11px] font-medium text-zinc-400">{label}</div>
              {visibleChildren.map((child) => renderRailPopoverChild(child))}
            </div>
          )}
        </div>
      )
    }

    // expanded / overlay 态:可折叠父项 + 条件渲染 children
    return (
      <div key={item.key} className="flex flex-col gap-0.5">
        <motion.button
          onClick={toggleAdmin}
          onMouseEnter={() => setHoveredKey(item.key)}
          onMouseLeave={() => setHoveredKey(null)}
          whileHover={{ backgroundColor: 'rgba(63, 63, 70, 0.3)' }}
          whileTap={{ scale: 0.98 }}
          className={`group relative flex items-center gap-2.5 px-3 py-1.5 rounded-md cursor-pointer text-sm transition-colors duration-150 w-full text-left border outline-none select-none ${
            active
              ? 'bg-indigo-500/10 text-zinc-100 font-medium border-transparent'
              : 'text-zinc-400 border-transparent hover:bg-zinc-800/50 hover:text-zinc-200'
          }`}
          type="button"
          aria-expanded={adminOpen}
        >
          {active && (
            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-indigo-400 rounded-r" />
          )}
          <span
            className={`flex items-center justify-center shrink-0 w-5 transition-colors duration-150 ${
              active ? 'text-indigo-300' : 'text-zinc-400 group-hover:text-zinc-300'
            }`}
          >
            <IconComponent size={16} />
          </span>
          {isMenuTextVisible && <span className="flex-1 truncate">{label}</span>}
          {isMenuTextVisible && (
            <span className="shrink-0 text-zinc-400">
              {adminOpen ? <LucideIcons.ChevronDown size={14} /> : <LucideIcons.ChevronRight size={14} />}
            </span>
          )}
        </motion.button>
        <AnimatePresence initial={false}>
          {adminOpen && isMenuTextVisible && visibleChildren.length > 0 && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="overflow-hidden flex flex-col gap-0.5"
            >
              {visibleChildren.map((child) => renderLeafItem(child, true))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  }

  // rail popover 中的 child 项(精简渲染)
  const renderRailPopoverChild = (child: NavItem) => {
    const active = isActive(child)
    const IconComponent = getLucideIcon(child.icon)
    const label = getLabel(child)
    return (
      <button
        key={child.key}
        onClick={() => handleNav(child)}
        className={`flex items-center gap-2 w-full px-3 py-1.5 rounded text-sm text-left transition-colors ${
          active ? 'bg-indigo-500/10 text-zinc-100' : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'
        }`}
        type="button"
      >
        <IconComponent size={14} className={active ? 'text-indigo-300' : 'text-zinc-400'} />
        <span className="truncate">{label}</span>
      </button>
    )
  }

  // 通用项分发:有 children → admin 父项;否则叶子项
  const renderItem = (item: NavItem) => {
    if (item.children && item.children.length > 0) {
      return renderAdminParent(item)
    }
    return renderLeafItem(item)
  }

  // ── 宽度与定位 ──
  const asideWidth = isRail ? 'w-14' : 'w-[240px]'
  const asideClass = isOverlay
    ? `fixed left-0 top-14 bottom-0 ${asideWidth} z-50 bg-zinc-950/95 backdrop-blur-md border-r border-zinc-800/80 shadow-2xl shadow-black/80`
    : `relative h-full ${asideWidth} border-r border-zinc-800/80 bg-zinc-950`

  return (
    <>
      {/* 屏幕边缘 hover 触发区(仅 overlay 态)*/}
      {isOverlay && (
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
        initial={false}
        animate={
          isOverlay
            ? { x: isHoveredActive ? 0 : '-100%' }
            : { x: 0 }
        }
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        onMouseLeave={() => {
          if (isOverlay) {
            setIsHoveredActive(false)
            setHoveredKey(null)
          }
        }}
        className={`${asideClass} flex flex-col shrink-0 overflow-hidden`}
      >
        <nav
          className={`flex flex-col gap-1 ${isRail ? 'p-2' : 'p-3'} flex-1 overflow-y-auto`}
          aria-label="工作台侧边导航"
          onMouseLeave={() => setHoveredKey(null)}
        >
          {GROUP_ORDER.map((group) => {
            const items = groupedItems[group]
            if (items.length === 0) return null
            return (
              <div key={group} className="flex flex-col gap-0.5">
                {/* 分组标题(rail 态隐藏)*/}
                {isMenuTextVisible && (
                  <span className="text-[11px] font-medium text-zinc-400 px-3 mb-1 mt-2 select-none first:mt-0">
                    {getGroupLabel(group)}
                  </span>
                )}
                {/* rail 态下的分隔线 */}
                {!isMenuTextVisible && group !== 'collaboration' && (
                  <div className="border-t border-zinc-900/60 my-1.5 mx-2" />
                )}
                {items.map(renderItem)}
              </div>
            )
          })}

          {/* 底部 toggle:expanded ↔ rail */}
          <div className="mt-auto pt-4">
            {isRail ? (
              <motion.button
                onClick={toggleRail}
                onMouseEnter={() => setRailHoverKey('pin-sidebar')}
                onMouseLeave={() => setRailHoverKey(null)}
                whileHover={{ backgroundColor: 'rgba(63, 63, 70, 0.3)' }}
                whileTap={{ scale: 0.96 }}
                className="group relative flex items-center justify-center w-10 h-10 mx-auto rounded-md cursor-pointer transition-colors duration-150 text-zinc-400 hover:text-zinc-200"
                aria-label={t('nav.expand', { defaultValue: '展开侧边栏' })}
                type="button"
              >
                <LucideIcons.PanelLeftOpen size={18} />
                {railHoverKey === 'pin-sidebar' && (
                  <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 z-50 px-2 py-1 rounded-md bg-zinc-900 border border-zinc-700 text-xs text-zinc-100 whitespace-nowrap shadow-xl pointer-events-none">
                    {t('nav.expand', { defaultValue: '展开侧边栏' })}
                  </div>
                )}
              </motion.button>
            ) : (
              <motion.button
                onClick={toggleRail}
                onMouseEnter={() => setHoveredKey('pin-sidebar')}
                onMouseLeave={() => setHoveredKey(null)}
                whileHover={{ backgroundColor: 'rgba(63, 63, 70, 0.3)' }}
                whileTap={{ scale: 0.98 }}
                className="group relative flex items-center gap-2.5 px-3 py-1.5 rounded-md cursor-pointer text-sm transition-colors duration-150 w-full text-left text-zinc-400 hover:text-zinc-200"
                aria-label={t('nav.collapse', { defaultValue: '折叠为图标栏' })}
                type="button"
              >
                <span className="flex items-center justify-center shrink-0 w-5 text-zinc-400 group-hover:text-zinc-300 transition-colors">
                  <LucideIcons.PanelLeftClose size={16} />
                </span>
                {isMenuTextVisible && (
                  <span className="flex-1 truncate">
                    {t('nav.collapse', { defaultValue: '折叠为图标栏' })}
                  </span>
                )}
                {isMenuTextVisible && hoveredKey === 'pin-sidebar' && (
                  <span className="text-[9px] font-mono text-zinc-400 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800 shrink-0 select-none">
                    ⌘B
                  </span>
                )}
              </motion.button>
            )}
          </div>
        </nav>
      </motion.aside>
    </>
  )
}
export default RoleSidebar
