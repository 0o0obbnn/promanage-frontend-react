/**
 * @deprecated 运行时死代码（批次3 审计 2026-07-07）：无生产消费者，仅测试引用。
 * i18next 初始化（src/locales/index.ts）直接读 localStorage，不经过此 store。
 * workbenches 等组件读 i18n.language 而非此 store。保留仅为测试兼容。
 */
import { create } from 'zustand'

export type LocaleType = 'zh-CN' | 'en-US'
const VALID_LOCALES: readonly LocaleType[] = ['zh-CN', 'en-US']
const LOCALE_STORAGE_KEY = 'promanage-locale'

function isLocale(value: string): value is LocaleType {
  return VALID_LOCALES.some((l) => l === value)
}

interface LocaleState {
  locale: LocaleType
  setLocale: (newLocale: LocaleType) => void
  initLocale: () => void
}

export const useLocaleStore = create<LocaleState>((set) => ({
  locale: 'zh-CN',
  setLocale: (newLocale) => {
    localStorage.setItem(LOCALE_STORAGE_KEY, newLocale)
    set({ locale: newLocale })
  },
  initLocale: () => {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY)
    if (saved && isLocale(saved)) {
      set({ locale: saved })
    } else {
      const navLang = navigator.language
      const defaultLocale = navLang.startsWith('zh') ? 'zh-CN' : 'en-US'
      set({ locale: defaultLocale })
    }
  }
}))
