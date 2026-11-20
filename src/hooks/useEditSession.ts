/**
 * 编辑会话 hook：进入编辑开启会话 → 定时心跳（版本冲突检测）→ 关闭时释放锁。
 * 冲突（hasConflict=true）时置 conflict 状态由 UI 提示；卸载/离开时尽力关闭会话。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { editSessionApi, type EditSession } from '@/api/modules/documentSession'
import { getCurrentUserIdFromToken } from '@/utils/auth'
import { useAuthStore } from '@/stores/useAuthStore'

const HEARTBEAT_MS = 30_000

export interface EditSessionState {
  /** 编辑会话是否已建立 */
  sessionActive: boolean
  /** 其他用户的活跃会话（排除自己） */
  otherEditors: EditSession[]
  /** 心跳检测到版本冲突 */
  conflict: boolean
  start: () => Promise<void>
  stop: () => Promise<void>
}

export function useEditSession(documentId: number | undefined, clientVersion?: number): EditSessionState {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [otherEditors, setOtherEditors] = useState<EditSession[]>([])
  const [conflict, setConflict] = useState(false)
  const userId = useRef<number | null>(useAuthStore.getState().userInfo?.id ?? getCurrentUserIdFromToken())
  const versionRef = useRef<number | undefined>(undefined)
  versionRef.current = clientVersion

  const start = useCallback(async () => {
    if (documentId == null || sessionId) return
    try {
      const session = await editSessionApi.start(documentId)
      setSessionId(session.sessionId)
      // 立即拉取一次活跃会话，展示其他编辑者
      const all = await editSessionApi.listActive(documentId)
      setOtherEditors(all.filter((s) => s.editorId !== userId.current && s.status === 'ACTIVE'))
      if (all.some((s) => s.editorId !== userId.current && s.status === 'ACTIVE')) {
        toast.warning(t('views.document.editSession.othersEditing'))
      }
    } catch (err) {
      toast.error(t('views.document.editSession.startFailed', { error: err instanceof Error ? err.message : String(err) }))
    }
  }, [documentId, sessionId, t])

  const stop = useCallback(async () => {
    if (documentId == null || !sessionId) return
    try {
      await editSessionApi.close(documentId, sessionId)
    } finally {
      setSessionId(null)
      setOtherEditors([])
      setConflict(false)
      void qc.invalidateQueries({ queryKey: ['documents'] })
    }
  }, [documentId, sessionId, qc])

  // 心跳：会话活跃时每 30s 上报 clientVersion，服务端检测冲突
  useEffect(() => {
    if (!sessionId || documentId == null) return
    let cancelled = false
    const tick = async () => {
      try {
        const res = await editSessionApi.heartbeat(documentId, sessionId, versionRef.current)
        if (cancelled) return
        setConflict(Boolean(res.hasConflict))
        if (res.hasConflict) toast.error(t('views.document.editSession.conflict'))
      } catch { /* 心跳瞬时失败静默，下一轮重试 */ }
    }
    const timer = window.setInterval(tick, HEARTBEAT_MS)
    void tick()
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [sessionId, documentId, t])

  // 卸载/刷新时尽力释放锁（fetch keepalive 不依赖 axios 实例）
  useEffect(() => {
    if (!sessionId || documentId == null) return
    const sid = sessionId
    const release = () => {
      try {
        const token = getToken()
        void fetch(`/api/v1/documents/${documentId}/edit-sessions/${sid}`, {
          method: 'DELETE',
          keepalive: true,
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        })
      } catch { /* 释放失败由服务端会话过期兜底 */ }
    }
    window.addEventListener('pagehide', release)
    return () => {
      window.removeEventListener('pagehide', release)
      void editSessionApi.close(documentId, sid).catch(() => undefined)
    }
  }, [sessionId, documentId])

  return {
    sessionActive: Boolean(sessionId),
    otherEditors,
    conflict,
    start,
    stop,
  }
}
