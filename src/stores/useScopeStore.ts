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
