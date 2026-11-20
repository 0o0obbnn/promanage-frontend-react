import React, { useState, useEffect } from 'react'
import type { ThemeMode, SidebarState } from '@/types/chassis'
import { useThemeStore } from '@/stores/useThemeStore'
import { useEffectiveRole } from '@/hooks/useEffectiveRole'
import TopBar from './TopBar'
import RoleSidebar from './RoleSidebar'
import ProjectContextStrip from '@/components/chassis/ProjectContextStrip'
import { CommandPalette } from '@/components/common/CommandPalette'
import { useNavigate } from 'react-router-dom'
import { useNotificationUnreadCount } from '@/hooks/useNotification'

interface AppShellProps {
  theme?: ThemeMode
  sidebar?: SidebarState
  showProjectStrip?: boolean
  enableCommandPalette?: boolean
  topbarActions?: React.ReactNode
  children?: React.ReactNode
}

export const AppShell = ({
  theme = 'auto',
  sidebar = 'expanded',
  showProjectStrip = false,
  enableCommandPalette = true,
  topbarActions,
  children
}: AppShellProps) => {
  const effectiveRole = useEffectiveRole()
  const navigate = useNavigate()
  const { data: unreadCountData } = useNotificationUnreadCount()
  const notificationCount = unreadCountData?.total || 0

  const applyRoleTheme = useThemeStore((state) => state.applyRoleTheme)
  const initTheme = useThemeStore((state) => state.initTheme)

  const [sidebarState, setSidebarState] = useState<SidebarState>(sidebar)
  const [isCmdkOpen, setIsCmdkOpen] = useState(false)

  // Determine resolved theme
  const resolvedTheme: 'dark' | 'light' = theme !== 'auto'
    ? theme
    : ((effectiveRole?.startsWith('EXTERNAL_') ?? false) ? 'light' : 'dark')

  // Initialize theme on mount
  useEffect(() => {
    initTheme()
  }, [initTheme])

  // Watch and apply themes / roles dataset
  useEffect(() => {
    const el = document.documentElement
    el.dataset.role = (effectiveRole ?? '').toLowerCase().replace(/_/g, '-')
    
    // Toggle dark class
    el.classList.toggle('dark', resolvedTheme === 'dark')
    el.classList.toggle('light', resolvedTheme === 'light')
    el.setAttribute('data-theme', resolvedTheme)
    
    applyRoleTheme(effectiveRole)
  }, [effectiveRole, resolvedTheme, applyRoleTheme])

  // Watch and key listener for collapsing sidebar (Cmd+B / Ctrl+B)
  // 三态:expanded ↔ rail 切换;overlay 仅由屏幕边缘 hover 触发,不参与快捷键循环
  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey
      if (isMod && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        setSidebarState((prev) => (prev === 'expanded' ? 'rail' : 'expanded'))
      }
    }
    document.addEventListener('keydown', handleKeydown)
    return () => {
      document.removeEventListener('keydown', handleKeydown)
    }
  }, [])

  return (
    <div className="flex flex-col min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <TopBar
        role={effectiveRole}
        showSearch={true}
        enableCmdk={enableCommandPalette}
        notificationCount={notificationCount}
        onCmdkOpen={() => setIsCmdkOpen(true)}
        onSearchFocus={() => navigate('/search')}
        onNotificationClick={() => navigate('/notifications')}
        actions={topbarActions}
      />

      <div className="flex flex-1 overflow-hidden">
        <RoleSidebar
          role={effectiveRole}
          state={sidebarState}
          onToggle={setSidebarState}
        />

        <main className="flex-1 p-6 overflow-y-auto flex flex-col bg-zinc-900/10">
          {showProjectStrip && <ProjectContextStrip mode="compact" />}
          {children}
        </main>
      </div>

      <CommandPalette open={isCmdkOpen} onOpenChange={setIsCmdkOpen} />
    </div>
  )
}
export default AppShell
