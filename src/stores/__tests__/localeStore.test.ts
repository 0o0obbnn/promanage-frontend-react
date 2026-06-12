import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { useLocaleStore } from '../useLocaleStore'

describe('useLocaleStore', () => {
  beforeEach(() => {
    localStorage.clear()
    // Reset Zustand store state before each test
    const { setLocale } = useLocaleStore.getState()
    setLocale('zh-CN')
  })

  afterEach(() => {
    localStorage.clear()
  })

  it('should initialize with default locale zh-CN', () => {
    const { locale } = useLocaleStore.getState()
    expect(locale).toBe('zh-CN')
  })

  it('should change locale when setLocale is called', () => {
    const { setLocale } = useLocaleStore.getState()
    setLocale('en-US')
    
    const { locale } = useLocaleStore.getState()
    expect(locale).toBe('en-US')
    expect(localStorage.getItem('promanage-locale')).toBe('en-US')
  })

  it('should recover locale from localStorage on initLocale', () => {
    localStorage.setItem('promanage-locale', 'en-US')
    
    const { initLocale } = useLocaleStore.getState()
    initLocale()

    const { locale } = useLocaleStore.getState()
    expect(locale).toBe('en-US')
  })
})
