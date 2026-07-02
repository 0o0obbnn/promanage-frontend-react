import { create } from 'zustand'
import type { UserRole } from '@/types/global'

export type ThemeMode = 'dark' | 'light' | 'system'
const VALID_THEMES: readonly ThemeMode[] = ['dark', 'light', 'system']
const THEME_STORAGE_KEY = 'promanage-theme'

function isThemeMode(value: string): value is ThemeMode {
  return VALID_THEMES.some((t) => t === value)
}

function getSystemPreference(): 'dark' | 'light' {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return 'light'
}

interface ThemeState {
  theme: ThemeMode
  isDark: () => boolean
  isLight: () => boolean
  setTheme: (newTheme: ThemeMode) => void
  toggleTheme: () => void
  initTheme: () => void
  applyRoleTheme: (role: UserRole) => void
}

export const useThemeStore = create<ThemeState>((set, get) => {
  const isDark = () => {
    const { theme } = get()
    if (theme === 'system') {
      return getSystemPreference() === 'dark'
    }
    return theme === 'dark'
  }

  const isLight = () => !isDark()

  const applyThemeAttr = () => {
    const dark = isDark()
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
  }

  return {
    theme: 'system',
    isDark,
    isLight,
    setTheme: (newTheme) => {
      localStorage.setItem(THEME_STORAGE_KEY, newTheme)
      set({ theme: newTheme })
      applyThemeAttr()
    },
    toggleTheme: () => {
      const dark = isDark()
      const nextTheme: ThemeMode = dark ? 'light' : 'dark'
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
      set({ theme: nextTheme })
      applyThemeAttr()
    },
    initTheme: () => {
      const saved = localStorage.getItem(THEME_STORAGE_KEY)
      if (saved && isThemeMode(saved)) {
        set({ theme: saved })
      }
      applyThemeAttr()

      if (typeof window !== 'undefined' && window.matchMedia) {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
        mediaQuery.addEventListener('change', () => {
          if (get().theme === 'system') {
            document.documentElement.setAttribute('data-theme', getSystemPreference())
          }
        })
      }
    },
    applyRoleTheme: (role) => {
      document.documentElement.setAttribute('data-role', role)
    }
  }
})
