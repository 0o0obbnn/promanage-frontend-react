import React, { useRef, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { useCopilotStore } from '@/stores/useCopilotStore'
import { AIDraftPreviewCard } from './AIDraftPreviewCard'
import { AIDraftPromptInput } from './AIDraftPromptInput'
import { AIDraftActionGroup } from './AIDraftActionGroup'

export const AIDraftOverlay = () => {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const agentStore = useCopilotStore()
  const chatEndRef = useRef<HTMLDivElement>(null)

  const isVisible = !!agentStore.activeDraftType
  const draftType = agentStore.activeDraftType
  const copilotState = agentStore.copilotState

  // Auto-scroll chat history to bottom
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [agentStore.chatMessages, copilotState])

  const handleClose = () => {
    agentStore.resetCopilot()
  }

  const getDraftTypeName = (type: string | null) => {
    if (type === 'requirement_split') return t('views.dashboard.aiDraft.requirementSplit')
    if (type === 'what_if_simulation') return t('views.dashboard.aiDraft.whatIfSimulation')
    if (type === 'weekly_report') return t('views.dashboard.aiDraft.weeklyReport')
    return ''
  }

  const formatTime = (ts: number) => {
    const date = new Date(ts)
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`
  }

  // Note: AnimatePresence handles mount/unmount animation.
  // isVisible gates rendering via the conditional in the return.

  return (
    <AnimatePresence>
      {isVisible && (
    <div className="fixed inset-0 z-50 flex items-center justify-center select-none">
      {/* Backdrop */}
      <motion.div
        onClick={handleClose}
        className="absolute inset-0 bg-zinc-950/70 backdrop-blur-md"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      />

      {/* Main Container Card */}
      <motion.div
        className="relative z-10 w-[95vw] max-w-[1200px] h-[85vh] bg-zinc-900/90 border border-indigo-500/25 rounded-2xl shadow-2xl shadow-indigo-500/10 flex flex-col overflow-hidden backdrop-blur-2xl"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ type: 'tween', duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800/80 bg-zinc-950/20">
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse shadow-[0_0_8px_#6366f1]" />
            <span className="text-sm font-bold text-zinc-100 font-serif">
              🧠 {t('views.dashboard.aiDraft.stagingArea')}
            </span>
            <span className="bg-gradient-to-r from-purple-500/20 to-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-[10px] px-2.5 py-0.5 rounded-full font-semibold">
              {getDraftTypeName(draftType)}
            </span>
          </div>

          <button
            onClick={handleClose}
            className="text-zinc-500 hover:text-zinc-300 p-1 hover:bg-zinc-800/50 rounded-lg transition-all cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0 bg-[radial-gradient(circle_at_10%_10%,rgba(99,102,241,0.02),transparent)]">
          {/* Left Pane: Preview and fine tuning */}
          <div className="flex-[3] border-r border-zinc-800/80 flex flex-col overflow-hidden min-h-0">
            <AIDraftPreviewCard />
          </div>

          {/* Right Pane: HIL Interaction Loop */}
          <div className="flex-[2] flex flex-col overflow-hidden bg-zinc-950/20 min-h-0">
            <div className="p-4 border-b border-zinc-800/80 bg-zinc-950/20 flex flex-col">
              <span className="text-xs font-bold text-zinc-200">
                🤖 {t('views.dashboard.aiDraft.correctionTitle')}
              </span>
              <span className="text-[10px] text-zinc-500 mt-0.5">
                {t('views.dashboard.aiDraft.correctionDesc')}
              </span>
            </div>

            {/* Chat message logs */}
            <div className="flex-1 p-4 overflow-y-auto min-h-0 space-y-4 select-text">
              {/* Bot greetings */}
              <div className="flex gap-3 items-start max-w-[85%] select-none">
                <div className="w-7 h-7 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold shrink-0 text-xs">
                  🤖
                </div>
                <div className="bg-indigo-500/5 border border-indigo-500/10 text-zinc-400 text-xs p-3 rounded-2xl rounded-tl-none leading-relaxed">
                  <span className="font-bold text-indigo-400 block mb-1">
                    {locale === 'zh-CN' ? 'AI 协同官' : 'AI Copilot'}
                  </span>
                  {t('views.dashboard.aiDraft.assistantGreetings')}
                </div>
              </div>

              {/* Chat messages history */}
              {agentStore.chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 max-w-[85%] ${
                    msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold ${
                      msg.role === 'user'
                        ? 'bg-indigo-600 text-white font-sans'
                        : 'bg-purple-600/10 border border-purple-500/20 text-purple-400'
                    }`}
                  >
                    {msg.role === 'user' ? 'PM' : '🤖'}
                  </div>
                  <div
                    className={`p-3 rounded-2xl text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-indigo-500/10 border border-indigo-500/30 text-zinc-200 rounded-tr-none'
                        : 'bg-purple-500/5 border border-purple-500/10 text-zinc-300 rounded-tl-none'
                    }`}
                  >
                    <p className="m-0 break-words">{msg.content}</p>
                    <span className="text-[9px] text-zinc-600 block text-right mt-1.5 font-mono">
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>
                </div>
              ))}

              {/* Bot thinking indicator */}
              {copilotState === 'thinking' && (
                <div className="flex gap-3 items-start max-w-[85%]">
                  <div className="w-7 h-7 rounded-full bg-purple-600/10 border border-purple-500/20 flex items-center justify-center text-purple-400 font-bold shrink-0 text-xs animate-pulse">
                    🤖
                  </div>
                  <div className="bg-purple-500/5 border border-purple-500/10 p-3.5 rounded-2xl rounded-tl-none flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce delay-100" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce delay-200" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce delay-300" />
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Chat prompt input */}
            <AIDraftPromptInput />
          </div>
        </div>

        {/* Footer Actions */}
        <AIDraftActionGroup />
      </motion.div>
    </div>
      )}
    </AnimatePresence>
  )
}
export default AIDraftOverlay
