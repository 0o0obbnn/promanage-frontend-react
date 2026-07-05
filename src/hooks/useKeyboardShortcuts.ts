import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

export interface ShortcutConfig {
  key: string
  meta?: boolean  // Cmd on Mac, Ctrl on Windows
  alt?: boolean
  shift?: boolean
  action: () => void
  description: string
}

interface UseKeyboardShortcutsOptions {
  /** Triggered when the "?" help shortcut is pressed. */
  onShowHelp?: () => void
}

/**
 * 全局键盘快捷键钩子。
 *
 * 已注册:
 * - Alt+G/P/T/D/C: 模块导航 (工作台/项目/任务/文档/变更)
 * - /: 聚焦搜索框 (若存在)
 * - Shift+?: 显示快捷键帮助
 *
 * 注意: Cmd+K (命令面板) 与 Cmd+B (侧栏折叠) 由 CommandPalette / AppShell 单独维护,
 * 这里不重复注册, 避免冲突。
 */
export function useKeyboardShortcuts(options?: UseKeyboardShortcutsOptions) {
  const navigate = useNavigate()

  useEffect(() => {
    const focusSearch = () => {
      const el = document.querySelector('[data-tour="search"]')
        ?? document.querySelector('input[type="search"]')
      el?.focus()
    }

    const shortcuts: ShortcutConfig[] = [
      { key: 'g', alt: true, action: () => navigate('/dashboard'), description: '前往工作台' },
      { key: 'p', alt: true, action: () => navigate('/projects'), description: '前往项目' },
      { key: 't', alt: true, action: () => navigate('/tasks'), description: '前往任务' },
      { key: 'd', alt: true, action: () => navigate('/documents'), description: '前往文档' },
      { key: 'c', alt: true, action: () => navigate('/changes'), description: '前往变更' },
      { key: '/', action: focusSearch, description: '聚焦搜索' },
      { key: '?', shift: true, action: () => options?.onShowHelp?.(), description: '显示快捷键帮助' },
    ]

    const handler = (e: KeyboardEvent) => {
      // Don't trigger when typing in inputs (unless it's a navigation shortcut with Alt)
      const target = e.target
      const isTyping =
        target instanceof HTMLElement && (
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable
        )

      for (const s of shortcuts) {
        if (
          e.key.toLowerCase() === s.key.toLowerCase() &&
          !!s.meta === (e.metaKey || e.ctrlKey) &&
          !!s.alt === e.altKey &&
          !!s.shift === e.shiftKey
        ) {
          // Alt shortcuts are global; other shortcuts are suppressed while typing.
          if (isTyping && !s.alt) continue
          e.preventDefault()
          s.action()
          return
        }
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [navigate, options])
}
