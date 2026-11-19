/**
 * Markdown 在线编辑面板（M4 协同编辑对接）。
 * 进入编辑 → 建立编辑会话（30s 心跳做版本冲突检测）→ 保存为新版本 → 关闭会话。
 * 其他活跃编辑者与会话冲突在顶部提示条展示。
 */
import { useEffect, useState } from 'react'
import MDEditor from '@uiw/react-md-editor'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { Users, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { uploadDocumentVersion } from '@/api/modules/document'
import { useEditSession } from '@/hooks/useEditSession'

interface MarkdownEditorPanelProps {
  documentId: number
  version: string
  initialContent: string
  onExit: () => void
}

export function MarkdownEditorPanel({ documentId, version, initialContent, onExit }: MarkdownEditorPanelProps) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [content, setContent] = useState(initialContent)
  const parsedVersion = Number(version)
  const clientVersion = Number.isFinite(parsedVersion) && parsedVersion > 0 ? parsedVersion : undefined
  const { sessionActive, otherEditors, conflict, start, stop } = useEditSession(documentId, clientVersion)

  // 挂载即建立编辑会话
  useEffect(() => {
    void start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData()
      formData.append('file', new Blob([content], { type: 'text/markdown' }), 'content.md')
      formData.append('changes', t('views.document.editSession.saveChanges'))
      return uploadDocumentVersion(documentId, formData)
    },
    onSuccess: async () => {
      toast.success(t('views.document.editSession.savedToast'))
      await stop()
      void qc.invalidateQueries({ queryKey: ['document', documentId] })
      void qc.invalidateQueries({ queryKey: ['document-versions', documentId] })
      onExit()
    },
    onError: (err: unknown) => {
      toast.error(t('views.document.editSession.saveFailed', { error: err instanceof Error ? err.message : String(err) }))
    },
  })

  const exit = async () => {
    await stop()
    onExit()
  }

  return (
    <div data-color-mode="dark" className="space-y-3">
      {/* 会话状态条 */}
      <div className="flex items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-900/60 px-3 py-2">
        <div className="flex items-center gap-3 text-xs">
          {sessionActive ? (
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {t('views.document.editSession.active')}
            </span>
          ) : (
            <span className="text-zinc-400">{t('views.document.editSession.inactive')}</span>
          )}
          {otherEditors.length > 0 && (
            <span className="inline-flex items-center gap-1 text-amber-400">
              <Users size={13} />
              {t('views.document.editSession.otherEditors', { count: otherEditors.length, ids: otherEditors.map((s) => `#${s.editorId}`).join(', ') })}
            </span>
          )}
          {conflict && (
            <span className="inline-flex items-center gap-1 text-red-400">
              <TriangleAlert size={13} />
              {t('views.document.editSession.conflictBanner')}
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending || conflict || !sessionActive}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8"
          >
            {t('views.document.editSession.save')}
          </Button>
          <Button
            onClick={() => void exit()}
            className="bg-zinc-700 hover:bg-zinc-600 text-white text-xs h-8"
          >
            {t('views.document.editSession.exit')}
          </Button>
        </div>
      </div>

      <MDEditor
        value={content}
        onChange={(v) => setContent(v ?? '')}
        height={480}
        preview="edit"
        hideToolbar={false}
        style={{ background: 'transparent' }}
      />
    </div>
  )
}
