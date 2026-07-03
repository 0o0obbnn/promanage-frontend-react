import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './locales'
import App from './App.tsx'
import { useAuthStore } from './stores/useAuthStore'
import { MotionConfigProvider } from './components/common/MotionConfigProvider'

// 恢复登录状态
useAuthStore.getState().restoreFromLocalStorage()

const rootEl = document.getElementById('root')
if (!rootEl) {
  throw new Error('Root element #root not found')
}

createRoot(rootEl).render(
  <StrictMode>
    <MotionConfigProvider>
      <App />
    </MotionConfigProvider>
  </StrictMode>,
)

