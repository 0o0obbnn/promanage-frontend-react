import React, { useEffect } from 'react'
import type { UserRole } from '@/types/global'

interface TopBarProps {
  role: UserRole
  showSearch?: boolean
  enableCmdk?: boolean
  notificationCount?: number
  onCmdkOpen?: () => void
  onSearchFocus?: () => void
  onNotificationClick?: () => void
  logo?: React.ReactNode
  center?: React.ReactNode
  actions?: React.ReactNode
}

export const TopBar = ({
  showSearch = true,
  enableCmdk = true,
  notificationCount = 0,
  onCmdkOpen,
  onSearchFocus,
  onNotificationClick,
  logo,
  center,
  actions
}: TopBarProps) => {
  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey
      if (isMod && e.key === '/') {
        e.preventDefault()
        if (onSearchFocus) onSearchFocus()
      }
      if (isMod && e.key === 'k') {
        e.preventDefault()
        if (onCmdkOpen) onCmdkOpen()
      }
    }

    document.addEventListener('keydown', handleKeydown)
    return () => {
      document.removeEventListener('keydown', handleKeydown)
    }
  }, [onSearchFocus, onCmdkOpen])

  return (
    <header className="flex items-center justify-between h-14 px-4 bg-zinc-950 border-b border-zinc-800/80 shrink-0 gap-4">
      <div className="flex items-center min-w-[160px]">
        {logo || (
          <span className="font-mono text-xs font-bold tracking-[0.08em] text-zinc-100 select-none">
            PROMANAGE
          </span>
        )}
      </div>

      <div className="flex items-center flex-1">
        {center}
      </div>

      <div className="flex items-center gap-2">
        {showSearch && (
          <button
            onClick={onSearchFocus}
            data-tour="search"
            className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 border border-zinc-800 hover:border-zinc-700/80 rounded-md cursor-pointer transition-all duration-150"
            aria-label="搜索 (⌘/)"
            type="button"
          >
            <span className="text-zinc-400 hover:text-zinc-400">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
            </span>
            <span className="text-xs text-zinc-400">搜索…</span>
            <span className="text-[10px] text-zinc-400 px-1 py-0.5 bg-zinc-950 rounded font-mono">⌘/</span>
          </button>
        )}

        {enableCmdk && (
          <button
            onClick={onCmdkOpen}
            className="flex items-center justify-center w-9 h-9 rounded-md text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 transition-all cursor-pointer border-none bg-transparent"
            title="命令面板 (⌘K)"
            aria-label="命令面板"
            type="button"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
            </svg>
          </button>
        )}

        <button
          onClick={onNotificationClick}
          data-tour="notifications"
          className="relative flex items-center justify-center w-9 h-9 rounded-md text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 transition-all cursor-pointer border-none bg-transparent"
          title="通知"
          aria-label="通知"
          type="button"
        >
          <span className="flex">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </span>
          {notificationCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 bg-red-600 text-[9px] font-bold text-white rounded-full flex items-center justify-center shadow-md shadow-red-600/30">
              {notificationCount > 99 ? '99+' : notificationCount}
            </span>
          )}
        </button>

        {actions}
      </div>
    </header>
  )
}
export default TopBar
