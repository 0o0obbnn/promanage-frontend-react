import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { useThemeStore } from '../useThemeStore'

describe('useThemeStore', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
    document.documentElement.removeAttribute('data-role')
    // Reset Zustand store state
    const { setTheme } = useThemeStore.getState()
    setTheme('system')
  })

  afterEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('should initialize with default theme system', () => {
    const { theme } = useThemeStore.getState()
    expect(theme).toBe('system')
  })

  it('should set theme and update localStorage and document element attributes', () => {
    const { setTheme } = useThemeStore.getState()
    setTheme('dark')
    
    const { theme } = useThemeStore.getState()
    expect(theme).toBe('dark')
    expect(localStorage.getItem('promanage-theme')).toBe('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })

  it('should toggle theme correctly', () => {
    const { setTheme, toggleTheme } = useThemeStore.getState()
    setTheme('light')
    toggleTheme()
    
    expect(useThemeStore.getState().theme).toBe('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    
    toggleTheme()
    expect(useThemeStore.getState().theme).toBe('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
  })

  it('should apply role theme to document element', () => {
    const { applyRoleTheme } = useThemeStore.getState()
    applyRoleTheme('ROLE_PROJECT_MANAGER')
    expect(document.documentElement.getAttribute('data-role')).toBe('ROLE_PROJECT_MANAGER')
  })
})
