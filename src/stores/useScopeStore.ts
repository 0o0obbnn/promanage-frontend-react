/**
 * @deprecated 死代码（批次3 审计 2026-07-07）：无生产消费者，仅测试引用。
 * `flushAudit` 是 no-op stub（清空 buffer 但不发送到后端）。
 * 角色预览功能（previewRole）已被 dashboard 显式忽略（见 dashboard.test.tsx 断言）。
 * 保留仅为测试兼容；后续应在清理测试后整体移除。
 */
import { create } from 'zustand'
import { useAuthStore } from './useAuthStore'
import { getPrimaryRole } from '@/lib/role-adapter'
import type { UserInfo, UserRole } from '@/schemas/auth'
import type { AuditEntry } from '@/types/chassis'

interface ScopeState {
  previewRole: UserRole | null
  auditBuffer: AuditEntry[]

  // Selectors
  isPreviewing: () => boolean

  // Actions
  enterPreview: (role: UserRole) => void
  exitPreview: () => void
  pushAudit: (entry: AuditEntry) => void
  flushAudit: () => Promise<void>
}

export const useScopeStore = create<ScopeState>((set, get) => ({
  previewRole: null,
  auditBuffer: [],

  isPreviewing: () => get().previewRole !== null,

  enterPreview: (role) => {
    const authStore = useAuthStore.getState()
    const userInfo: UserInfo | null = authStore.userInfo
    const realRole = getPrimaryRole(userInfo)
    if (realRole !== 'SUPER_ADMIN') {
      console.warn('[useScopeStore] Only SUPER_ADMIN can enter preview mode')
      return
    }
    set({ previewRole: role })

    get().pushAudit({
      traceId: crypto.randomUUID(),
      role: realRole,
      scope: 'role-preview',
      action: 'preview',
      timestamp: new Date().toISOString(),
    })
  },

  exitPreview: () => {
    set({ previewRole: null })
  },

  pushAudit: (entry) => {
    set((state) => {
      const nextBuffer = [...state.auditBuffer, entry]
      if (nextBuffer.length > 200) {
        nextBuffer.shift()
      }
      return { auditBuffer: nextBuffer }
    })
  },

  flushAudit: async () => {
    if (get().auditBuffer.length === 0) return
    set({ auditBuffer: [] })
  },
}))
