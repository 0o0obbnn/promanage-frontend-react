import React, { useState, useRef, useEffect } from 'react'
import { Send, Zap, Loader2 } from 'lucide-react'
import { useAgentStore } from '@/stores/useAgentStore'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

interface AIDraftPromptInputProps {
  onSendSuccess?: () => void
}

export const AIDraftPromptInput = ({ onSendSuccess }: AIDraftPromptInputProps) => {
  const { i18n } = useTranslation()
  const locale = i18n.language

  const agentStore = useAgentStore()
  const [inputPrompt, setInputPrompt] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const isThinking = agentStore.copilotState === 'thinking'

  // Dynamic textarea height adjustment
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(120, textareaRef.current.scrollHeight)}px`
    }
  }, [inputPrompt])

  const getQuickChips = (type: string | null) => {
    if (type === 'requirement_split') {
      return locale === 'zh-CN'
        ? ['增加安全审计任务并给QA智脑', '让小李全权负责前端组件', '把后端任务指派给阿伟并设置为 Critical']
        : ['Add audit task and assign to QA', 'Assign frontend tasks to Lee', 'Assign backend task to Al and set Critical']
    }
    if (type === 'what_if_simulation') {
      return locale === 'zh-CN'
        ? ['如果增加1位后端资源呢？', '若去掉安全审计瓶颈呢？']
        : ['What if we add 1 backend engineer?', 'What if we remove audit bottleneck?']
    }
    if (type === 'weekly_report') {
      return locale === 'zh-CN'
        ? ['切换至简练的高管视角', '扩充工程交付细节描述']
        : ['Switch to concise executive view', 'Expand engineering detail descriptions']
    }
    return []
  }

  const showAgentDemoWarning = (error?: unknown) => {
    toast.warning(error instanceof Error ? error.message : agentStore.agentModeNotice)
  }

  const handleSendPrompt = async (promptText: string) => {
    const prompt = promptText.trim()
    if (!prompt || isThinking) return

    try {
      await agentStore.triggerPromptCorrection(prompt)
      if (onSendSuccess) {
        onSendSuccess()
      }
    } catch (error) {
      showAgentDemoWarning(error)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputPrompt.trim() || isThinking) return
    const prompt = inputPrompt
    setInputPrompt('')
    handleSendPrompt(prompt)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      const prompt = inputPrompt
      setInputPrompt('')
      handleSendPrompt(prompt)
    }
  }

  const chips = getQuickChips(agentStore.activeDraftType)

  return (
    <div className="space-y-4">
      {/* Quick correction chips */}
      {chips.length > 0 && (
        <div className="px-4 py-2 border-t border-zinc-800/80 bg-zinc-950/20">
          <span className="text-[10px] font-mono text-zinc-500 flex items-center gap-1 mb-2">
            <Zap size={10} className="text-amber-500" />
            {locale === 'zh-CN' ? '双向协同快捷纠错' : 'QUICK CORRECTION CHIPS'}
          </span>
          <div className="flex flex-wrap gap-2">
            {chips.map((chip) => (
              <button
                key={chip}
                onClick={() => handleSendPrompt(chip)}
                disabled={isThinking}
                className="bg-zinc-900/60 hover:bg-indigo-500/10 border border-zinc-800 hover:border-indigo-500/30 text-zinc-400 hover:text-indigo-400 rounded-md py-1 px-2.5 text-[10px] text-left cursor-pointer transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input bar */}
      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-3 p-4 bg-zinc-950/40 border-t border-zinc-800/80"
      >
        <textarea
          ref={textareaRef}
          rows={1}
          value={inputPrompt}
          onChange={(e) => setInputPrompt(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isThinking}
          placeholder={
            locale === 'zh-CN'
              ? '向 AI 协同官发送纠错指令...'
              : 'Send corrective prompt to AI Copilot...'
          }
          className="flex-1 min-h-[38px] max-h-[120px] bg-zinc-900/40 hover:bg-zinc-900/60 focus:bg-zinc-900/80 border border-zinc-800/80 focus:border-indigo-500/50 rounded-xl text-xs text-zinc-200 placeholder-zinc-500 p-2.5 resize-none outline-none focus:ring-1 focus:ring-indigo-500/30 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          disabled={isThinking || !inputPrompt.trim()}
          className="w-[38px] h-[38px] flex items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:from-zinc-900 disabled:to-zinc-900 text-white disabled:text-zinc-600 border border-indigo-500/20 disabled:border-zinc-800/80 shadow-lg shadow-indigo-500/10 transition-all cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          {isThinking ? (
            <Loader2 size={14} className="animate-spin text-zinc-500" />
          ) : (
            <Send size={14} />
          )}
        </button>
      </form>
    </div>
  )
}
export default AIDraftPromptInput
