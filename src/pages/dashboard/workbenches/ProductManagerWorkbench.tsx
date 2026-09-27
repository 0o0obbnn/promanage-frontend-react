import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Zap,
  FolderOpen,
  Calendar,
  Eye,
  Smile,
  Star,
  Info,
  Edit3,
  Send,
  Bot,
  Plus,
  Rocket,
  FileText,
  TrendingUp,
  RefreshCw,
  AlertTriangle,
  Check,
  X,
  Loader2
} from 'lucide-react'
import { useCopilotStore } from '@/stores/useCopilotStore'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import { useAuthStore } from '@/stores/useAuthStore'
import { getPmFeedbackAggregate } from '@/api/modules/dashboard'
import type { PmFeedbackAggregate } from '@/types/dashboard'
import { BentoCell } from '../components/BentoCell'
import { toast } from 'sonner'
import dayjs from 'dayjs'
import { AIDraftOverlay } from '../components/AIDraftOverlay/AIDraftOverlay'
import { AIDraftButton } from '../components/AIDraftOverlay/AIDraftButton'

export const ProductManagerWorkbench = () => {
  const { t } = useTranslation()

  const aiDraftEnabled = useFeatureFlag('AI_DRAFT')
  const agentStore = useCopilotStore()
  const userInfo = useAuthStore((state) => state.userInfo)

  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<PmFeedbackAggregate | null>(null)
  const [refreshingBrief, setRefreshingBrief] = useState(false)
  const [decidingExperimentId, setDecidingExperimentId] = useState<number | null>(null)

  const userName = userInfo?.realName || userInfo?.username || 'Yount'
  const currentDate = dayjs().format('YYYY-MM-DD')

  const roadmapTags = [
    { key: 'llm', icon: Star },
    { key: 'okr', icon: FolderOpen },
    { key: 'turbo', icon: Zap },
    { key: 'mobileSearch', icon: Eye },
    { key: 'collab', icon: Smile },
    { key: 'kanban', icon: FolderOpen },
    { key: 'automation', icon: Zap },
    { key: 'customFields', icon: Edit3 },
    { key: 'gantt', icon: Calendar },
    { key: 'security', icon: Info },
    { key: 'export', icon: Send },
    { key: 'integrations', icon: Bot },
    { key: 'notifications', icon: Info },
    { key: 'recommendations', icon: Star }
  ]

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await getPmFeedbackAggregate()
      setData(res)
    } catch {
      toast.error(t('views.dashboard.productManagerWorkbench.fetchFailed'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-once fetch
  }, [])

  const formatDate = (dateStr: string) => {
    return dayjs(dateStr).format('YYYY-MM-DD HH:mm')
  }

  const showAgentDemoWarning = (error?: unknown) => {
    toast.warning(error instanceof Error ? error.message : agentStore.agentModeNotice)
  }

  const ensureAgentDemoMode = () => {
    if (!aiDraftEnabled) return false
    if (agentStore.isAgentMockMode) return true
    showAgentDemoWarning()
    return false
  }

  const handleRefreshBrief = async () => {
    if (!ensureAgentDemoMode()) return
    setRefreshingBrief(true)
    try {
      await new Promise((resolve) => setTimeout(resolve, 800))
      useCopilotStore.setState({
        dailyPulseBrief: t('views.dashboard.productManagerWorkbench.demoBriefContent')
      })
      toast.success(t('views.dashboard.productManagerWorkbench.demoBriefRefreshed'))
    } finally {
      setRefreshingBrief(false)
    }
  }

  const handleExperimentDecision = async (id: number, decision: 'rollout' | 'abort') => {
    if (!ensureAgentDemoMode()) return
    setDecidingExperimentId(id)
    try {
      await new Promise((resolve) => setTimeout(resolve, 800))
      if (decision === 'rollout') {
        toast.success(t('views.dashboard.productManagerWorkbench.demoRollout', { id }))
      } else {
        toast.warning(t('views.dashboard.productManagerWorkbench.demoAbort', { id }))
      }
      if (data) {
        setData({
          ...data,
          experimentDecisions: data.experimentDecisions.filter((e) => e.id !== id)
        })
      }
    } finally {
      setDecidingExperimentId(null)
    }
  }

  const handleFeedbackContext = async (topic: string) => {
    if (!ensureAgentDemoMode()) return
    try {
      toast.info(t('views.dashboard.productManagerWorkbench.demoReqSplit', { topic }))
      await agentStore.runRequirementSplit(topic, t('views.dashboard.productManagerWorkbench.reqSplitTopic', { topic }))
    } catch (error) {
      showAgentDemoWarning(error)
    }
  }

  const handleWeeklyReport = async () => {
    if (!ensureAgentDemoMode()) return
    try {
      toast.info(t('views.dashboard.productManagerWorkbench.demoWeeklyReport'))
      await agentStore.runWeeklyReport()
    } catch (error) {
      showAgentDemoWarning(error)
    }
  }

  const handleWhatIfSimulation = async () => {
    if (!ensureAgentDemoMode()) return
    try {
      toast.info(t('views.dashboard.productManagerWorkbench.demoWhatIf'))
      await agentStore.runWhatIfSimulation('what-if-sim', t('views.dashboard.productManagerWorkbench.whatIfSimPayload'))
    } catch (error) {
      showAgentDemoWarning(error)
    }
  }

  const handleAction = (actionType: string, payload?: string) => {
    toast.success(`Success: ${actionType} ${payload ? `(${payload})` : ''}`)
  }

  const handleTagClick = (tagKey: string) => {
    toast.success(`Tag clicked: ${tagKey}`)
  }

  return (
    <div className="space-y-6 w-full text-zinc-100" data-role="product-manager">
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
          <span className="text-xs font-mono text-indigo-400">
            {t('views.dashboard.productManagerWorkbench.loading')}
          </span>
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Top Greeting and Stats Bar */}
          <header className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-indigo-500/20 pb-4 gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-mono text-indigo-400 tracking-wider">
                PRODUCT WORKBENCH // {t('views.dashboard.productManagerWorkbench.badge')}
              </span>
              <h1 className="text-2xl font-semibold font-serif mt-2 bg-gradient-to-r from-zinc-100 via-indigo-300 to-zinc-400 bg-clip-text text-transparent">
                {t('views.dashboard.productManagerWorkbench.greeting', { name: userName })}
              </h1>
              <span className="text-[10px] font-mono text-zinc-400 mt-1 block">OPERATOR_ME // {currentDate}</span>
            </div>
            <div className="flex gap-2 flex-wrap text-xs">
              <div className="flex items-center gap-1.5 py-1 px-3 bg-zinc-900 border border-zinc-800 rounded-full text-zinc-400">
                <FileText size={12} />
                <span>{t('views.dashboard.productManagerWorkbench.prdDrafts')}</span>
              </div>
              <div className="flex items-center gap-1.5 py-1 px-3 bg-zinc-900 border border-zinc-800 rounded-full text-zinc-400">
                <Rocket size={12} />
                <span>{t('views.dashboard.productManagerWorkbench.releaseReady')}</span>
              </div>
              <div className="flex items-center gap-1.5 py-1 px-3 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 font-semibold">
                <TrendingUp size={12} />
                <span>{t('views.dashboard.productManagerWorkbench.npsScore')}</span>
              </div>
            </div>
          </header>

          {/* AI Morning Brief Banner (gated by AI_DRAFT flag) */}
          {aiDraftEnabled && (
          <section className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 bg-indigo-500/5 border border-indigo-500/20 rounded-2xl gap-4">
            <div className="flex gap-3 items-start">
              <span className="p-2 bg-indigo-500/15 border border-indigo-500/20 rounded-full text-indigo-400 shrink-0">
                <Zap size={14} className="animate-pulse" />
              </span>
              <div>
                <span className="text-[10px] font-mono text-indigo-300 tracking-wider uppercase block font-semibold">{t('views.dashboard.productManagerWorkbench.morningBriefLabel')}</span>
                <p className="text-xs text-zinc-300 mt-1 leading-relaxed">{agentStore.dailyPulseBrief}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={handleRefreshBrief}
                disabled={refreshingBrief}
                className="flex items-center gap-1.5 py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-[10px] font-semibold border-none cursor-pointer transition-all disabled:opacity-50"
              >
                {refreshingBrief ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                <span>{t('views.dashboard.productManagerWorkbench.reAnalyze')}</span>
              </button>
              <span className="text-[10px] font-mono border border-indigo-500/30 text-indigo-400 bg-indigo-500/10 py-1 px-2 rounded font-semibold">Insight Engine</span>
            </div>
          </section>
          )}

          {/* Symmetrical columns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Col: Anti-patterns, Pain points, Roadmap */}
            <div className="space-y-6">
              {/* Anti-Patterns */}
              <BentoCell
                title={
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="text-rose-500" size={16} />
                    <span className="text-zinc-100 font-serif text-sm font-semibold">{t('views.dashboard.productManagerWorkbench.antiPatterns')}</span>
                  </div>
                }
              >
                <div className="space-y-3.5 mt-2">
                  {(aiDraftEnabled ? agentStore.antiPatterns : []).map((item) => (
                    <div key={item.id} className="p-4 bg-zinc-950/40 border border-zinc-850 rounded-xl space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${item.severity === 'Red' ? 'bg-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]' : 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]'}`} />
                        <span className="text-[9px] font-mono text-zinc-400 uppercase">{item.type}</span>
                        <span className="text-xs font-semibold text-zinc-200">{item.title}</span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed font-mono pl-3.5">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </BentoCell>

              {/* Feedback pain points */}
              <BentoCell
                title={
                  <div className="flex items-center gap-2">
                    <Smile className="text-indigo-400" size={16} />
                    <span className="text-zinc-100 font-serif text-sm font-semibold">{t('views.dashboard.productManagerWorkbench.feedbackAggregate')}</span>
                  </div>
                }
              >
                <div className="space-y-3 mt-2">
                  {data.urgentTopics.map((topic) => (
                    <div key={topic.topic} className="flex justify-between items-center gap-4 p-3 bg-zinc-950/40 border border-zinc-850 rounded-xl">
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-zinc-200 truncate">{topic.topic}</span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded font-mono uppercase ${
                            topic.sentiment === 'positive' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : topic.sentiment === 'negative' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-zinc-800 text-zinc-400'
                          }`}>
                            {topic.sentiment}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-400">{t('views.dashboard.productManagerWorkbench.feedbackCount', { count: topic.feedbackCount })}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleFeedbackContext(topic.topic)}
                          className="py-1 px-2.5 rounded bg-zinc-850 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 font-mono text-[10px] font-semibold border border-zinc-800 transition-all cursor-pointer"
                        >
                          {t('views.dashboard.productManagerWorkbench.split')}
                        </button>
                        <button
                          onClick={() => handleAction('writePrd', topic.topic)}
                          className="py-1 px-3 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-[10px] font-bold border-none transition-all cursor-pointer shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20"
                        >
                          {t('views.dashboard.productManagerWorkbench.writePrd')}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </BentoCell>

              {/* Q2 Roadmap */}
              <BentoCell
                title={
                  <div className="flex items-center gap-2">
                    <Calendar className="text-indigo-400" size={16} />
                    <span className="text-zinc-100 font-serif text-sm font-semibold">{t('views.dashboard.productManagerWorkbench.roadmapTitle')}</span>
                  </div>
                }
              >
                <div className="flex flex-wrap gap-2 mt-2">
                  {roadmapTags.map((tag) => {
                    const TagIcon = tag.icon
                    return (
                      <button
                        key={tag.key}
                        onClick={() => handleTagClick(tag.key)}
                        className="flex items-center gap-1.5 py-1.5 px-3 rounded-xl bg-zinc-950/40 border border-zinc-850 hover:border-zinc-750 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 text-xs font-mono transition-all cursor-pointer"
                      >
                        <TagIcon size={12} />
                        <span>{tag.key}</span>
                      </button>
                    )
                  })}
                </div>
              </BentoCell>
            </div>

            {/* Right Col: Experiments, Drafts, Competitor Radar */}
            <div className="space-y-6">
              {/* Experiments */}
              <BentoCell
                title={
                  <div className="flex items-center gap-2">
                    <Star className="text-indigo-400" size={16} />
                    <span className="text-zinc-100 font-serif text-sm font-semibold">{t('views.dashboard.productManagerWorkbench.experiments')}</span>
                  </div>
                }
              >
                <div className="space-y-4 mt-2">
                  {data.experimentDecisions.length === 0 ? (
                    <div className="text-xs font-mono text-zinc-400 py-6 text-center">{t('views.dashboard.productManagerWorkbench.noExperiments')}</div>
                  ) : (
                    data.experimentDecisions.map((exp) => (
                      <div key={exp.id} className="p-4 bg-zinc-950/40 border border-zinc-850 rounded-xl space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-semibold text-zinc-200">{exp.name}</span>
                          <span className="text-[9px] font-mono text-amber-500 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded font-bold uppercase">PENDING_DECISION</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-zinc-400">
                          <div>
                            {t('views.dashboard.productManagerWorkbench.keyMetric')}: <span className="text-zinc-300 font-semibold">{exp.metric.name}</span>
                          </div>
                          <div className="text-right">
                            {t('views.dashboard.productManagerWorkbench.lift')}: <span className="text-emerald-400 font-bold">+{exp.metric.delta * 100}%</span>
                          </div>
                        </div>
                        <div className="text-[10px] font-mono text-zinc-400">
                          {t('views.dashboard.productManagerWorkbench.ciRange')}: [{(exp.metric.ci95[0] * 100).toFixed(1)}%, {(exp.metric.ci95[1] * 100).toFixed(1)}%]
                        </div>
                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            onClick={() => handleExperimentDecision(exp.id, 'abort')}
                            disabled={decidingExperimentId === exp.id}
                            className="flex items-center gap-1 py-1 px-2.5 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-mono text-[10px] font-semibold border border-rose-500/20 transition-all cursor-pointer disabled:opacity-50 bg-transparent"
                          >
                            <X size={10} />
                            <span>{t('views.dashboard.productManagerWorkbench.abortBtn')}</span>
                          </button>
                          <button
                            onClick={() => handleExperimentDecision(exp.id, 'rollout')}
                            disabled={decidingExperimentId === exp.id}
                            className="flex items-center gap-1 py-1 px-3 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-[10px] font-bold border-none transition-all cursor-pointer disabled:opacity-50 shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20"
                          >
                            <Check size={10} />
                            <span>{t('views.dashboard.productManagerWorkbench.rolloutBtn')}</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </BentoCell>

              {/* Drafts */}
              <BentoCell
                title={
                  <div className="flex items-center gap-2">
                    <FileText className="text-indigo-400" size={16} />
                    <span className="text-zinc-100 font-serif text-sm font-semibold">{t('views.dashboard.productManagerWorkbench.myDrafts')}</span>
                  </div>
                }
              >
                <div className="space-y-3.5 mt-2">
                  {data.prdDrafts.map((draft) => (
                    <div
                      key={draft.id}
                      onClick={() => handleAction('writePrd', draft.title)}
                      className="p-3 bg-zinc-950/40 border border-zinc-850 hover:border-indigo-500/30 rounded-xl flex justify-between items-center transition-all cursor-pointer"
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="text-xs font-semibold text-zinc-300 truncate">{draft.title}</span>
                        <span className="text-[9px] font-mono text-zinc-400">LAST_MOD // {formatDate(draft.updatedAt)}</span>
                      </div>
                      <span className="text-[9px] font-mono bg-zinc-900 border border-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded font-bold uppercase">{draft.status}</span>
                    </div>
                  ))}
                </div>
              </BentoCell>

              {/* Competitor Radar */}
              <BentoCell
                title={
                  <div className="flex items-center gap-2">
                    <Star className="text-indigo-400" size={16} />
                    <span className="text-zinc-100 font-serif text-sm font-semibold">{t('views.dashboard.productManagerWorkbench.competitorRadar')}</span>
                  </div>
                }
              >
                <div className="space-y-4 mt-2">
                  {data.competitorRadar.map((comp) => (
                    <div key={comp.competitor} className="p-4 bg-zinc-950/20 border border-zinc-850 rounded-xl space-y-2.5">
                      <h2 className="text-xs font-bold font-mono text-indigo-400">{comp.competitor}</h2>
                      <div className="space-y-2">
                        {comp.moves.map((move, moveIdx) => (
                          <div key={moveIdx} className="flex justify-between items-start text-xs border-b border-zinc-850/50 pb-2 last:border-0 last:pb-0 gap-3">
                            <div className="space-y-0.5 min-w-0">
                              <p className="text-zinc-300 truncate leading-snug">{move.summary}</p>
                              <span className="text-[9px] font-mono text-zinc-400 block">{move.date}</span>
                            </div>
                            <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase font-mono shrink-0 ${
                              move.impact === 'high' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : move.impact === 'med' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-zinc-800 text-zinc-400'
                            }`}>
                              {move.impact}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </BentoCell>
            </div>
          </div>

          {/* PM Action Command Dock */}
          <footer className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-xl">
            <div className="shrink-0 text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest">// PM_COMMAND_DOCK · {t('views.dashboard.productManagerWorkbench.commandDock')}</div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                onClick={() => handleAction('newPrd')}
                className="flex items-center gap-1.5 py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-bold border-none cursor-pointer transition-all shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20"
              >
                <Plus size={14} />
                <span>{t('views.dashboard.productManagerWorkbench.newPrd')}</span>
              </button>
              <button
                onClick={() => handleAction('quickPreview')}
                className="flex items-center gap-1.5 py-2 px-4 rounded-xl border border-zinc-800 hover:border-zinc-700 hover:text-zinc-200 text-zinc-400 font-mono text-xs font-medium cursor-pointer transition-all bg-transparent"
              >
                <Eye size={14} />
                <span>{t('views.dashboard.productManagerWorkbench.quickPreview')}</span>
              </button>
              <button
                onClick={handleWhatIfSimulation}
                className="flex items-center gap-1.5 py-2 px-4 rounded-xl border border-zinc-800 hover:border-zinc-700 hover:text-zinc-200 text-zinc-400 font-mono text-xs font-medium cursor-pointer transition-all bg-transparent"
              >
                <Calendar size={14} />
                <span>{t('views.dashboard.productManagerWorkbench.whatIfSim')}</span>
              </button>
              <button
                onClick={handleWeeklyReport}
                className="flex items-center gap-1.5 py-2 px-4 rounded-xl border border-zinc-800 hover:border-zinc-700 hover:text-zinc-200 text-zinc-400 font-mono text-xs font-medium cursor-pointer transition-all bg-transparent"
              >
                <Send size={14} />
                <span>{t('views.dashboard.productManagerWorkbench.weeklyReport')}</span>
              </button>
              <button
                onClick={() => handleAction('qaBot')}
                className="flex items-center gap-1.5 py-2 px-4 rounded-xl border border-zinc-800 hover:border-zinc-700 hover:text-zinc-200 text-zinc-400 font-mono text-xs font-medium cursor-pointer transition-all bg-transparent"
              >
                <Bot size={14} />
                <span>{t('views.dashboard.productManagerWorkbench.qaBot')}</span>
              </button>
            </div>
          </footer>
        </div>
      ) : (
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="text-zinc-400 font-mono text-xs">{t('views.dashboard.productManagerWorkbench.noData')}</div>
        </div>
      )}
      {aiDraftEnabled && (
        <>
          <AIDraftOverlay />
          <AIDraftButton />
        </>
      )}
    </div>
  )
}
export default ProductManagerWorkbench
