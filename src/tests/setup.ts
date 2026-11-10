import '@testing-library/jest-dom/vitest'

const createStorageMock = () => {
  let store: Record<string, string> = {}
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = String(value)
    },
    removeItem: (key: string) => {
      delete store[key]
    },
    clear: () => {
      store = {}
    },
    key: (index: number) => Object.keys(store)[index] ?? null,
    get length() {
      return Object.keys(store).length
    }
  }
}

const localStorageMock = createStorageMock()
const sessionStorageMock = createStorageMock()

Object.defineProperty(window, 'localStorage', {
  configurable: true,
  value: localStorageMock
})

Object.defineProperty(window, 'sessionStorage', {
  configurable: true,
  value: sessionStorageMock
})

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: localStorageMock
})

Object.defineProperty(globalThis, 'sessionStorage', {
  configurable: true,
  value: sessionStorageMock
})

class MockNotification {
  static permission: NotificationPermission = 'default'
  static requestPermission = async () => MockNotification.permission
  onclick: ((this: Notification, ev: Event) => void) | null = null

  constructor(
    public title: string,
    public options?: unknown
  ) {}

  close() {}
}

Object.defineProperty(window, 'Notification', {
  configurable: true,
  writable: true,
  value: MockNotification
})

Object.defineProperty(globalThis, 'Notification', {
  configurable: true,
  writable: true,
  value: MockNotification
})

class MockAudio {
  play() {
    return Promise.resolve()
  }
  pause() {}
  currentTime = 0
}

Object.defineProperty(window, 'Audio', {
  configurable: true,
  writable: true,
  value: MockAudio
})

Object.defineProperty(globalThis, 'Audio', {
  configurable: true,
  writable: true,
  value: MockAudio
})

// Mock echarts to prevent canvas errors in jsdom
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const mockECharts = {
  init: () => ({
    setOption: () => {},
    resize: () => {},
    dispose: () => {},
    clear: () => {},
    getDom: () => document.createElement('div'),
    getWidth: () => 0,
    getHeight: () => 0
  }),
  use: () => {},
  registerTheme: () => {},
  registerMap: () => {}
}

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false
  })
})

// locales 初始化会读 localStorage，必须在上方 mock 安装后动态导入；锁定中文避免 jsdom 默认 en-US
localStorageMock.setItem('promanage-locale', 'zh-CN')
const { default: i18n } = await import('@/locales')
await i18n.changeLanguage('zh-CN')
