import React from 'react'
import { Brain } from 'lucide-react'
import { useCopilotStore } from '@/stores/useCopilotStore'
import { useTranslation } from 'react-i18next'

interface AIDraftButtonProps {
  onClick?: () => void
}

export const AIDraftButton = ({ onClick }: AIDraftButtonProps) => {
  const { t } = useTranslation()
  const agentStore = useCopilotStore()

  const hasActiveDraft = !!agentStore.activeDraftType

  if (!hasActiveDraft) return null

  return (
    <button
      onClick={onClick}
      className="fixed bottom-6 right-6 z-50 flex items-center justify-center p-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-full shadow-2xl shadow-indigo-500/30 border border-indigo-400/40 hover:scale-110 active:scale-95 transition-all duration-300 group cursor-pointer"
      title={t('views.dashboard.aiDraftButton.viewTitle')}
    >
      <div className="relative">
        {/* Pulsing rings around the button */}
        <span className="absolute -inset-2 rounded-full bg-indigo-500/20 animate-ping opacity-75" />
        <Brain className="w-6 h-6 animate-pulse" />
      </div>
      <span className="max-w-0 overflow-hidden group-hover:max-w-xs group-hover:ml-2 font-semibold text-xs font-mono tracking-tight transition-all duration-500 ease-out whitespace-nowrap">
        {t('views.dashboard.aiDraftButton.label')}
      </span>
    </button>
  )
}
export default AIDraftButton
