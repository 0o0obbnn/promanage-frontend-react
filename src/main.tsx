import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './locales'
import App from './App.tsx'
import { useAuthStore } from './stores/useAuthStore'

// 恢复登录状态
useAuthStore.getState().restoreFromLocalStorage()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

