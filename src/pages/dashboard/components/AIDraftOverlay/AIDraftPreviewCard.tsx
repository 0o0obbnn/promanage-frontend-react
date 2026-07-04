import React, { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Trash2, Plus, Zap, AlertTriangle, Info, Terminal, User } from 'lucide-react'
import { useCopilotStore } from '@/stores/useCopilotStore'
import { sanitizeHtml } from '@/utils/security'
import { toast } from 'sonner'

export const AIDraftPreviewCard = () => {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const agentStore = useCopilotStore()
  const [isExecutiveView, setIsExecutiveView] = useState(false)

  const isThinking = agentStore.copilotState === 'thinking'

  const formattedReportHtml = useMemo(() => {
    if (!agentStore.draftWeeklyReport) return ''
    const raw = agentStore.draftWeeklyReport
      .replace(/^### (.*$)/gim, '<h3 class="text-sm font-bold text-zinc-100 border-b border-zinc-800 pb-2 mt-4 mb-2 first:mt-0">$1</h3>')
      .replace(/^- \*\*(.*?)\*\*：(.*$)/gim, '<li class="my-1.5 ml-4 list-square text-zinc-300"><strong>$1</strong>: $2</li>')
      .replace(/^- (.*$)/gim, '<li class="my-1.5 ml-4 list-square text-zinc-300">$1</li>')
      .replace(/\n/g, '<br/>')
    // 用 DOMPurify 净化后再注入，防止 AI 草稿中的 <script> / onerror 等 stored XSS
    return sanitizeHtml(raw, {
      ALLOWED_TAGS: ['h3', 'li', 'strong', 'br', 'b', 'i', 'em', 'p', 'ul', 'ol'],
      ALLOWED_ATTR: ['class'],
    })
  }, [agentStore.draftWeeklyReport])

  const toggleReportView = async (exec: boolean) => {
    setIsExecutiveView(exec)
    try {
      if (exec) {
        await agentStore.correctPrompt(
          locale === 'zh-CN'
            ? '请帮我把周报切换成简练的高管汇报视角'
            : 'Please help me switch the weekly report to a concise executive view'
        )
      } else {
        await agentStore.correctPrompt(
          locale === 'zh-CN'
            ? '请帮我切换回详细工程视角'
            : 'Please help me switch back to the detailed engineering view'
        )
      }
    } catch (error) {
      toast.warning(error instanceof Error ? error.message : agentStore.agentModeNotice)
    }
  }

  const getRiskLabel = (risk: 'Red' | 'Yellow' | 'Green') => {
    if (risk === 'Red') return `🔴 ${t('views.dashboard.aiDraft.riskRed')}`
    if (risk === 'Yellow') return `🟡 ${t('views.dashboard.aiDraft.riskYellow')}`
    return `🟢 ${t('views.dashboard.aiDraft.riskGreen')}`
  }

  const getRiskBadgeClass = (risk: 'Red' | 'Yellow' | 'Green') => {
    if (risk === 'Red') return 'bg-red-500/10 text-red-400 border-red-500/20'
    if (risk === 'Yellow') return 'bg-amber-500/10 text-amber-400 border-amber-500/20'
    return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
  }

  const handleAddDraftTask = () => {
    try {
      agentStore.addDraftTask()
    } catch (error) {
      toast.warning(error instanceof Error ? error.message : agentStore.agentModeNotice)
    }
  }

  return (
    <div className="flex flex-col h-full overflow-hidden select-none">
      <div className="p-4 border-b border-zinc-800/80 bg-zinc-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-xs font-bold text-zinc-200">
            📋 {t('views.dashboard.aiDraft.paneTitle')}
          </span>
          <span className="text-[10px] text-zinc-400 mt-0.5">
            {t('views.dashboard.aiDraft.paneDesc')}
          </span>
        </div>
      </div>

      <div className="flex-1 p-6 overflow-y-auto min-h-0 space-y-4">
        {/* Mode 1: 需求拆解 (requirement_split) */}
        {agentStore.activeDraftType === 'requirement_split' && (
          <div className="space-y-4">
            <div className="space-y-3">
              {agentStore.draftTasks.map((task, idx) => (
                <div
                  key={task.id}
                  className="flex flex-col md:flex-row md:items-center bg-zinc-950/40 border border-zinc-850 hover:border-zinc-800 rounded-xl p-4 gap-4 transition-all duration-300"
                >
                  <div className="font-mono font-bold text-cyan-400 text-xs shrink-0">
                    #0{idx + 1}
                  </div>

                  <div className="flex-1">
                    <input
                      type="text"
                      value={task.title}
                      disabled={isThinking}
                      onChange={(e) => agentStore.updateDraftTask(task.id, { title: e.target.value })}
                      placeholder={locale === 'zh-CN' ? '子任务名称...' : 'Sub-task name...'}
                      className="w-full bg-transparent border-b border-dashed border-zinc-800 focus:border-indigo-500/60 text-xs text-zinc-200 py-1 outline-none transition-all duration-300"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-4 shrink-0">
                    {/* Assignee Input */}
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[10px] text-zinc-400 font-mono">
                        {t('views.dashboard.aiDraft.assignTo')}
                      </span>
                      <div className="relative">
                        <User className="absolute left-2 top-1/2 -translate-y-1/2 text-zinc-400 w-3 h-3" />
                        <input
                          type="text"
                          value={task.assignee}
                          disabled={isThinking}
                          onChange={(e) => agentStore.updateDraftTask(task.id, { assignee: e.target.value })}
                          placeholder={t('views.dashboard.aiDraft.unassigned')}
                          className="w-20 pl-6 pr-2 py-1 bg-zinc-900/60 border border-zinc-800 rounded-lg text-[10px] text-zinc-200 outline-none focus:border-indigo-500/40 text-center"
                        />
                      </div>
                    </div>

                    {/* Priority Selector */}
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[10px] text-zinc-400 font-mono">
                        {t('views.dashboard.aiDraft.priority')}
                      </span>
                      <select
                        value={task.priority}
                        disabled={isThinking}
                        onChange={(e) => agentStore.updateDraftTask(task.id, { priority: e.target.value })}
                        className={`bg-zinc-900 border border-zinc-800 focus:border-indigo-500/40 rounded-lg text-[10px] text-zinc-200 px-2 py-1 outline-none cursor-pointer font-medium ${
                          task.priority === 'Critical'
                            ? 'text-red-400'
                            : task.priority === 'High'
                              ? 'text-amber-400'
                              : task.priority === 'Medium'
                                ? 'text-yellow-400'
                                : 'text-emerald-400'
                        }`}
                      >
                        <option value="Critical">🔴 {locale === 'zh-CN' ? '致命' : 'Critical'}</option>
                        <option value="High">🟠 {locale === 'zh-CN' ? '高' : 'High'}</option>
                        <option value="Medium">🟡 {locale === 'zh-CN' ? '中' : 'Medium'}</option>
                        <option value="Low">🟢 {locale === 'zh-CN' ? '低' : 'Low'}</option>
                      </select>
                    </div>

                    {/* Delete button */}
                    <button
                      onClick={() => agentStore.deleteDraftTask(task.id)}
                      disabled={isThinking}
                      className="p-1 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={handleAddDraftTask}
              disabled={isThinking}
              className="flex items-center gap-1.5 py-2 px-4 rounded-xl border border-dashed border-zinc-800 hover:border-indigo-500/50 hover:bg-indigo-500/5 text-indigo-400 hover:text-indigo-300 font-semibold text-xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus size={14} />
              <span>{t('views.dashboard.aiDraft.appendTask')}</span>
            </button>
          </div>
        )}

        {/* Mode 2: 排期模拟 (what_if_simulation) */}
        {agentStore.activeDraftType === 'what_if_simulation' && agentStore.whatIfResult && (
          <div className="space-y-6">
            {/* Timeline comparison */}
            <div className="flex flex-col sm:flex-row items-center justify-around gap-6 bg-zinc-950/20 border border-zinc-850 p-6 rounded-2xl">
              <div className="w-full sm:max-w-[180px] p-4 bg-zinc-900/40 border border-zinc-800/80 rounded-xl text-center space-y-1.5">
                <span className="text-[10px] text-zinc-400 font-mono block">
                  📅 {t('views.dashboard.aiDraft.originalTimeline')}
                </span>
                <span className="font-mono text-base font-bold text-zinc-400">
                  {agentStore.whatIfResult.originalDate}
                </span>
              </div>

              <div className="flex flex-col items-center shrink-0">
                <Zap className="text-cyan-400 w-5 h-5 animate-bounce" />
                <div className="w-16 h-0.5 bg-gradient-to-r from-zinc-850 via-cyan-400 to-zinc-850 mt-1" />
              </div>

              <div className={`w-full sm:max-w-[180px] p-4 border rounded-xl text-center space-y-1.5 ${getRiskBadgeClass(agentStore.whatIfResult.riskLevel)}`}>
                <span className="text-[10px] text-zinc-400 font-mono block">
                  🚀 {t('views.dashboard.aiDraft.aiPredicted')}
                </span>
                <span className="font-mono text-base font-bold text-glow">
                  {agentStore.whatIfResult.predictedDate}
                </span>
              </div>
            </div>

            {/* Risk warning */}
            <div className={`border-l-4 p-4 rounded-r-xl bg-zinc-950/20 ${
              agentStore.whatIfResult.riskLevel === 'Red'
                ? 'border-red-500 bg-red-500/5'
                : agentStore.whatIfResult.riskLevel === 'Yellow'
                  ? 'border-amber-500 bg-amber-500/5'
                  : 'border-emerald-500 bg-emerald-500/5'
            }`}>
              <div className="flex items-center justify-between gap-4 mb-2">
                <span className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                  <AlertTriangle size={12} className={agentStore.whatIfResult.riskLevel === 'Red' ? 'text-red-400' : 'text-amber-400'} />
                  {t('views.dashboard.aiDraft.criticalPathAnalysis')}
                </span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${getRiskBadgeClass(agentStore.whatIfResult.riskLevel)}`}>
                  {getRiskLabel(agentStore.whatIfResult.riskLevel)}
                </span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {agentStore.whatIfResult.criticalPathChange}
              </p>
            </div>

            {/* Explanation box */}
            <div className="flex gap-2.5 bg-indigo-500/5 border border-indigo-500/10 p-4 rounded-xl">
              <Info size={16} className="text-indigo-400 shrink-0 mt-0.5" />
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                {t('views.dashboard.aiDraft.cpmTheory')}
              </p>
            </div>
          </div>
        )}

        {/* Mode 3: 项目周报 (weekly_report) */}
        {agentStore.activeDraftType === 'weekly_report' && (
          <div className="space-y-4 h-full flex flex-col">
            <div className="flex bg-zinc-950/40 border border-zinc-850 p-1 rounded-xl self-start gap-1">
              <button
                onClick={() => toggleReportView(false)}
                disabled={isThinking}
                className={`text-xs py-1.5 px-3 rounded-lg font-medium transition-all duration-300 cursor-pointer disabled:opacity-50 ${
                  !isExecutiveView
                    ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400'
                    : 'text-zinc-400 hover:text-zinc-300'
                }`}
              >
                🛠️ {t('views.dashboard.aiDraft.devView')}
              </button>
              <button
                onClick={() => toggleReportView(true)}
                disabled={isThinking}
                className={`text-xs py-1.5 px-3 rounded-lg font-medium transition-all duration-300 cursor-pointer disabled:opacity-50 ${
                  isExecutiveView
                    ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400'
                    : 'text-zinc-400 hover:text-zinc-300'
                }`}
              >
                👑 {t('views.dashboard.aiDraft.execView')}
              </button>
            </div>

            <div className="flex-1 bg-zinc-950/60 border border-zinc-850 rounded-xl flex flex-col overflow-hidden min-h-[300px]">
              <div className="bg-zinc-900/40 border-b border-zinc-850/80 py-2.5 px-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="bg-blue-600/25 border border-blue-500/30 text-blue-400 text-[9px] font-mono font-bold px-1 rounded uppercase">
                    WORD
                  </span>
                  <span className="text-[10px] font-mono text-zinc-400">
                    {t('views.dashboard.aiDraft.weeklyReportDraft')}.md
                  </span>
                </div>
                <Terminal className="text-zinc-400" size={12} />
              </div>
              <div className="flex-1 p-4 overflow-y-auto text-zinc-300 text-xs leading-relaxed space-y-2 select-text">
                <div
                  className="markdown-preview"
                  dangerouslySetInnerHTML={{ __html: formattedReportHtml }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
export default AIDraftPreviewCard
