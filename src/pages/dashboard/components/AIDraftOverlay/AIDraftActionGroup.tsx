import React from 'react'
import { useTranslation } from 'react-i18next'
import { Trash2, Check, Loader2 } from 'lucide-react'
import { useCopilotStore } from '@/stores/useCopilotStore'
import { toast } from 'sonner'

export const AIDraftActionGroup = () => {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const agentStore = useCopilotStore()
  const isThinking = agentStore.copilotState === 'thinking'

  const getStatusText = (state: string) => {
    if (state === 'thinking') return `🧠 ${t('views.dashboard.aiDraft.statusThinking')}`
    if (state === 'waiting_approval') return `🟢 ${t('views.dashboard.aiDraft.statusWaiting')}`
    if (state === 'completed') return `🏁 ${t('views.dashboard.aiDraft.statusCompleted')}`
    return `🟢 ${t('views.dashboard.aiDraft.statusNormal')}`
  }

  const showAgentDemoWarning = (error?: unknown) => {
    toast.warning(error instanceof Error ? error.message : agentStore.agentModeNotice)
  }

  const handleReject = () => {
    agentStore.resetCopilot()
    toast.info(locale === 'zh-CN' ? '草稿已丢弃且暂存区已清空。' : 'Draft discarded and staging area cleared.')
  }

  const handleApply = () => {
    try {
      agentStore.applyDraftToProduction()
      toast.success(
        locale === 'zh-CN'
          ? '授权发布成功！草稿方案已同步写入生产看板中。'
          : 'Authorization complete! Successfully merged draft to production.'
      )
    } catch (error) {
      showAgentDemoWarning(error)
    }
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t border-zinc-800/80 bg-zinc-950/20">
      {/* Left Status Indicator */}
      <div className="flex items-center gap-2 text-xs font-mono select-none">
        <span
          className={`w-2 h-2 rounded-full ${
            isThinking ? 'bg-indigo-500 animate-ping' : 'bg-emerald-500 animate-pulse'
          }`}
        />
        <span className="text-zinc-400">
          {getStatusText(agentStore.copilotState)}
        </span>
      </div>

      {/* Right Buttons */}
      <div className="flex items-center gap-3 w-full sm:w-auto">
        <button
          onClick={handleReject}
          className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl border border-zinc-800 hover:border-red-500/50 hover:bg-red-500/5 text-zinc-400 hover:text-red-400 font-semibold text-xs transition-all cursor-pointer"
        >
          <Trash2 size={13} />
          <span>{t('views.dashboard.aiDraft.discardDraft')}</span>
        </button>

        <button
          onClick={handleApply}
          disabled={isThinking}
          className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 py-2 px-5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:from-zinc-900 disabled:to-zinc-900 text-white disabled:text-zinc-600 border border-indigo-500/20 disabled:border-zinc-850/80 shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/40 transition-all font-semibold text-xs cursor-pointer disabled:cursor-not-allowed text-glow"
        >
          {isThinking ? (
            <Loader2 size={13} className="animate-spin text-zinc-500" />
          ) : (
            <Check size={13} />
          )}
          <span>{t('views.dashboard.aiDraft.applyProduction')}</span>
        </button>
      </div>
    </div>
  )
}
export default AIDraftActionGroup
