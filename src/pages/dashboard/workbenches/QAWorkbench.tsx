/* eslint-disable @typescript-eslint/no-unused-vars, react-hooks/exhaustive-deps */
import React, { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  RefreshCw,
  Plus,
  Play,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Activity,
  CheckCircle,
  Clock,
  XCircle,
  HelpCircle,
  Database,
  FlaskConical,
  Bug,
  ShieldCheck,
  Zap,
  ChevronUp,
  ChevronDown,
  Loader2
} from 'lucide-react'
import { useCopilotStore } from '@/stores/useCopilotStore'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import { getQaLab } from '@/api/modules/dashboard'
import type { QaLab } from '@/types/dashboard'
import { BentoCell } from '../components/BentoCell'
import { MetricValue } from '../components/MetricValue'
import { CyberProgress } from '../components/CyberProgress'
import { toast } from 'sonner'
import dayjs from 'dayjs'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

export const QAWorkbench = () => {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const aiDraftEnabled = useFeatureFlag('AI_DRAFT')
  const agentStore = useCopilotStore()
  const workspaceStore = useWorkspaceStore()

  const [loading, setLoading] = useState(true)
  const [qaData, setQaData] = useState<QaLab | null>(null)
  const [diagnosingPipeId, setDiagnosingPipeId] = useState<string | null>(null)
  const [confirmOverride, setConfirmOverride] = useState(false)

  // Drag and drop ordering of widgets
  const [cardOrder, setCardOrder] = useState<string[]>(['qa-cases', 'qa-executions', 'qa-pipelines', 'qa-queue'])
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null)

  const fetchQaData = async () => {
    setLoading(true)
    try {
      const res = await getQaLab()
      setQaData(res)
    } catch (err) {
      toast.error(locale === 'zh-CN' ? '获取 QA 实验室大盘数据失败' : 'Failed to fetch QA data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchQaData()
    workspaceStore.fetchPersonalizedCards()
  }, [])

  // Resolve card ordering
  const orderedCards = useMemo(() => {
    const cardsList = [
      { id: 'qa-cases', size: 'normal' },
      { id: 'qa-executions', size: 'normal' },
      { id: 'qa-pipelines', size: 'normal' },
      { id: 'qa-queue', size: 'large' }
    ]
    const cardsMap = new Map(cardsList.map((c) => [c.id, c]))
    return cardOrder
      .map((id) => cardsMap.get(id))
      .filter((c): c is Exclude<typeof c, undefined> => !!c)
  }, [cardOrder])

  // Calculated metrics
  const avgCoverage = useMemo(() => {
    if (!qaData || qaData.testMatrix.length === 0) return '0'
    const total = qaData.testMatrix.reduce((sum, item) => sum + item.coverage, 0)
    return (total / qaData.testMatrix.length).toFixed(1)
  }, [qaData])

  const activeDefectsCount = useMemo(() => {
    if (!qaData) return 0
    return qaData.defectLifecycle.filter((d) => d.state !== 'closed' && d.state !== 'verified').length
  }, [qaData])

  const gateStatusLabel = useMemo(() => {
    if (!qaData) return 'PENDING'
    return qaData.releaseGate.decision.toUpperCase()
  }, [qaData])

  const gateStatusClass = useMemo(() => {
    if (!qaData) return 'text-amber-400'
    const dec = qaData.releaseGate.decision
    if (dec === 'pass') return 'text-emerald-400'
    if (dec === 'block') return 'text-rose-400'
    return 'text-amber-400'
  }, [qaData])

  const formatTime = (timeStr: string) => {
    return dayjs(timeStr).format('YYYY-MM-DD HH:mm')
  }

  const handleRunSuite = (name: string) => {
    toast.success(locale === 'zh-CN' ? `测试套件 [${name}] 执行计划已调度，正在启动 Docker 云沙箱...` : `Suite [${name}] scheduled on sandbox.`)
  }

  const handleNewBug = () => {
    toast.info(locale === 'zh-CN' ? '正在拉起 Jira/GitHub Issue 测试模版...' : 'Opening Jira/GitHub template...')
  }

  const handleReevaluate = async () => {
    const loadingToast = toast.loading(locale === 'zh-CN' ? '正在重新扫描分支 E2E 与 Sonar 覆盖率...' : 'Scanning branch coverage...')
    await new Promise((resolve) => setTimeout(resolve, 800))
    toast.dismiss(loadingToast)
    toast.success(
      locale === 'zh-CN'
        ? '重评估完成。由于 E2E 覆盖率仍低于 65%，维持 BLOCK 拦截决策。'
        : 'Reevaluation complete. Low coverage blocks release.'
    )
  }

  const handleOverrideGate = () => {
    if (qaData) {
      setQaData({
        ...qaData,
        releaseGate: {
          ...qaData.releaseGate,
          decision: 'pass',
          blockers: []
        }
      })
      toast.warning(
        locale === 'zh-CN'
          ? '⚠️ 管理员强制签发 Release 准入豁免证书！当前发布门禁已置为 PASS。'
          : '⚠️ Override granted! Release gate set to PASS.'
      )
    }
  }

  const handleAdoptCase = (id: number) => {
    if (qaData) {
      setQaData({
        ...qaData,
        aiTestQueue: qaData.aiTestQueue.filter((item) => item.id !== id)
      })
      toast.success(
        locale === 'zh-CN'
          ? 'AI 测试用例已采纳，已自动导入 Playwright 主用例套件！'
          : 'AI test case adopted and loaded into Playwright.'
      )
    }
  }

  const showAgentDemoWarning = (error?: unknown) => {
    toast.warning(error instanceof Error ? error.message : agentStore.agentModeNotice)
  }

  const handleDiagnose = async (pipe: { id: string; title: string }) => {
    if (!aiDraftEnabled) return
    if (!agentStore.isAgentMockMode) {
      showAgentDemoWarning()
      return
    }
    setDiagnosingPipeId(pipe.id)
    try {
      toast.info(
        locale === 'zh-CN'
          ? `Demo 模式：正在预览超时流水线 #${pipe.id} 的诊断追踪`
          : `Demo: Waking up diagnostics for #${pipe.id}`
      )
      await agentStore.runPipelineScan(pipe.id, pipe.title)
    } catch (error) {
      showAgentDemoWarning(error)
    } finally {
      setDiagnosingPipeId(null)
    }
  }

  const pipelines = useMemo(
    () => [
      {
        id: 'E2E-708',
        title:
          locale === 'zh-CN'
            ? 'Playwright: 项目看板卡片拖拽回归缺陷'
            : 'Playwright: Project board card drag regression'
      }
    ],
    [locale]
  )

  // Drag and drop handlers
  const handleDragStart = (id: string) => {
    setDraggedCardId(id)
  }

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault()
    if (!draggedCardId || draggedCardId === targetId) return

    const draggedIdx = cardOrder.indexOf(draggedCardId)
    const targetIdx = cardOrder.indexOf(targetId)

    const nextOrder = [...cardOrder]
    nextOrder.splice(draggedIdx, 1)
    nextOrder.splice(targetIdx, 0, draggedCardId)
    setCardOrder(nextOrder)
  }

  const handleDragEnd = async () => {
    setDraggedCardId(null)
    await workspaceStore.saveCardOrder(cardOrder)
  }

  // C4 (WCAG 2.1.1): keyboard alternative to drag — swap the card with its neighbour
  // up/down the list. Performs the same reordering + persistence as drag.
  const moveCard = async (id: string, direction: -1 | 1) => {
    const currentIndex = cardOrder.indexOf(id)
    if (currentIndex === -1) return
    const targetIndex = currentIndex + direction
    if (targetIndex < 0 || targetIndex >= cardOrder.length) return
    const nextOrder = [...cardOrder]
    ;[nextOrder[currentIndex], nextOrder[targetIndex]] = [nextOrder[targetIndex], nextOrder[currentIndex]]
    setCardOrder(nextOrder)
    await workspaceStore.saveCardOrder(nextOrder)
  }

  return (
    <div className="space-y-6 w-full text-zinc-100" data-role="qa">
      {/* Header Block */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-zinc-805 pb-4 gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-mono text-emerald-400 tracking-wider">
            QA_LAB_SYSTEM_CONTROL // {locale === 'zh-CN' ? '测试实验室驾驶舱' : 'QA LAB CONTROL CENTER'}
          </span>
          <h1 className="text-2xl font-semibold font-serif tracking-tight text-zinc-100 mt-2">
            {locale === 'zh-CN' ? '测试矩阵与 AI 自动验证中心' : 'Test Matrix & AI Verification Center'}
          </h1>
        </div>
        <button
          onClick={fetchQaData}
          className="flex items-center gap-1.5 py-1.5 px-3 rounded-lg border border-zinc-800 hover:border-emerald-500/30 hover:text-emerald-400 text-zinc-400 text-xs font-mono transition-all cursor-pointer bg-transparent"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
          <span>REFRESH_LAB</span>
        </button>
      </header>

      {/* Lab Top Summary Metrics */}
      {!loading && qaData && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-emerald-950/5 border border-emerald-500/10 rounded-xl p-4 flex flex-col justify-between min-h-[80px]">
            <span className="text-[10px] font-mono text-zinc-400 tracking-wider uppercase">AVG_COVERAGE / 平均覆盖率</span>
            <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">{avgCoverage}%</div>
          </div>
          <div className="bg-rose-950/5 border border-rose-500/10 rounded-xl p-4 flex flex-col justify-between min-h-[80px]">
            <span className="text-[10px] font-mono text-zinc-400 tracking-wider uppercase">DEFECTS_ACTIVE / 活跃缺陷</span>
            <div className="text-2xl font-bold font-mono text-rose-500 mt-1">{activeDefectsCount}</div>
          </div>
          <div className="bg-amber-950/5 border border-amber-500/10 rounded-xl p-4 flex flex-col justify-between min-h-[80px]">
            <span className="text-[10px] font-mono text-zinc-400 tracking-wider uppercase">RELEASE_GATE / 门禁状态</span>
            <div className={`text-2xl font-bold font-mono mt-1 ${gateStatusClass}`}>{gateStatusLabel}</div>
          </div>
        </section>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
          <span className="text-xs font-mono text-emerald-500">
            {locale === 'zh-CN' ? '正在连接测试沙箱，拉取最新报告...' : 'Resolving sandbox logs and reports...'}
          </span>
        </div>
      ) : qaData ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {orderedCards.map((card, cardIndex) => {
            const isDragged = card.id === draggedCardId
            const isLarge = card.size === 'large'

            return (
              <div
                key={card.id}
                draggable
                onDragStart={() => handleDragStart(card.id)}
                onDragOver={(e) => handleDragOver(e, card.id)}
                onDragEnd={handleDragEnd}
                className={`bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 shadow-xl transition-all duration-300 relative ${
                  isLarge ? 'md:col-span-3' : 'md:col-span-1'
                } ${
                  isDragged ? 'opacity-30 border-dashed border-emerald-500' : 'hover:border-zinc-700/80 cursor-grab active:cursor-grabbing'
                }`}
              >
                {/* L corner ticks */}
                <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-emerald-500/30 rounded-tl-lg" />
                <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-emerald-500/30 rounded-br-lg" />

                {/* C4 (WCAG 2.1.1): 键盘可达的上移/下移按钮,替代鼠标拖拽排序 */}
                <div className="absolute top-2 right-2 flex gap-0.5 z-10">
                  <button
                    type="button"
                    className="p-1 rounded bg-zinc-800/60 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    aria-label="上移卡片"
                    disabled={cardIndex === 0}
                    onClick={() => moveCard(card.id, -1)}
                  >
                    <ChevronUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="p-1 rounded bg-zinc-800/60 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    aria-label="下移卡片"
                    disabled={cardIndex === orderedCards.length - 1}
                    onClick={() => moveCard(card.id, 1)}
                  >
                    <ChevronDown size={14} />
                  </button>
                </div>

                {card.id === 'qa-cases' && (
                  <div className="space-y-4 select-none">
                    <div>
                      <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">TEST_SUITE_MATRIX</span>
                      <h2 className="text-base font-semibold text-zinc-100 mt-0.5">{locale === 'zh-CN' ? '测试套件矩阵' : 'Test Suites'}</h2>
                    </div>
                    <div className="space-y-3.5">
                      {qaData.testMatrix.map((suite) => (
                        <div key={suite.suiteId} className="space-y-2 border-b border-zinc-800/40 pb-3 last:border-0 last:pb-0">
                          <div className="flex justify-between items-baseline text-xs">
                            <span className="font-semibold text-zinc-300">{suite.suiteName}</span>
                            <span className="text-[10px] font-mono text-zinc-400">
                              PASS: {suite.pass} | FAIL: {suite.fail} | SKIP: {suite.skip}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="flex-1">
                              <CyberProgress value={suite.coverage} color="emerald" />
                            </div>
                            <button
                              onClick={() => handleRunSuite(suite.suiteName)}
                              className="py-1 px-2.5 rounded bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 font-mono text-[9px] font-bold border border-emerald-500/20 transition-all cursor-pointer shrink-0"
                            >
                              {locale === 'zh-CN' ? '重新跑测' : 'RUN'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {card.id === 'qa-executions' && (
                  <div className="space-y-4 select-none">
                    <div>
                      <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">DEFECT_LIFECYCLE</span>
                      <h2 className="text-base font-semibold text-zinc-100 mt-0.5">{locale === 'zh-CN' ? '缺陷生命周期跟踪' : 'Defect Tracking'}</h2>
                    </div>
                    <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                      {qaData.defectLifecycle.map((defect) => (
                        <div key={defect.id} className="flex justify-between items-center p-2.5 bg-zinc-950/20 border border-zinc-850/60 rounded-xl text-xs gap-3">
                          <div className="flex items-center gap-2 truncate">
                            <span className="text-emerald-400 font-mono">#{defect.id}</span>
                            <span className="text-zinc-300 truncate">{defect.title}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className={`text-[9px] font-bold px-1 py-0.5 rounded uppercase ${
                              defect.severity === 'high' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-zinc-800 text-zinc-400'
                            }`}>
                              {defect.severity}
                            </span>
                            <span className="text-[9px] font-mono text-zinc-400 shrink-0">{defect.age}d</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={handleNewBug}
                      className="w-full flex items-center justify-center gap-1.5 py-2 border border-dashed border-emerald-500/30 rounded-xl text-emerald-400 hover:bg-emerald-500/5 transition-all text-xs cursor-pointer bg-transparent"
                    >
                      <Plus size={12} />
                      <span>{locale === 'zh-CN' ? '报告新缺陷' : 'Report Defect'}</span>
                    </button>
                  </div>
                )}

                {card.id === 'qa-pipelines' && (
                  <div className="space-y-4 select-none">
                    <div>
                      <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">RELEASE_GATE_DECISION</span>
                      <h2 className="text-base font-semibold text-zinc-100 mt-0.5">{locale === 'zh-CN' ? 'Sprint 发布门禁' : 'Release Gate'}</h2>
                    </div>
                    <div className="space-y-4">
                      <div className={`p-4 rounded-xl border flex flex-col gap-1.5 ${
                        qaData.releaseGate.decision === 'pass'
                          ? 'bg-emerald-950/10 border-emerald-500/30 text-emerald-400'
                          : 'bg-rose-950/10 border-rose-500/30 text-rose-400'
                      }`}>
                        <span className="text-[9px] font-mono text-zinc-400">SPRINT {qaData.releaseGate.sprintId} DECISION</span>
                        <div className="text-xl font-bold font-mono tracking-wide">{qaData.releaseGate.decision.toUpperCase()}</div>
                      </div>

                      <div className="space-y-2">
                        <span className="text-[9px] font-mono text-zinc-400 uppercase tracking-widest">// BLOCKING_ISSUES</span>
                        {qaData.releaseGate.blockers.length > 0 ? (
                          <ul className="space-y-1.5 text-xs text-zinc-400 pl-0 list-none">
                            {qaData.releaseGate.blockers.map((blk, idx) => (
                              <li key={idx} className="flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                <span>{blk}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="text-xs font-mono text-emerald-400">No blockers. Release approved.</div>
                        )}
                      </div>

                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={handleReevaluate}
                          className="py-1.5 px-3 rounded-lg border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200 text-xs font-semibold transition-all cursor-pointer bg-transparent"
                        >
                          {locale === 'zh-CN' ? '重新评估' : 'Reevaluate'}
                        </button>
                        {qaData.releaseGate.decision !== 'pass' && (
                          <button
                            onClick={() => setConfirmOverride(true)}
                            className="py-1.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold border-none cursor-pointer transition-all"
                          >
                            {locale === 'zh-CN' ? '强制通过' : 'Override'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {card.id === 'qa-queue' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 select-none mt-2">
                    {/* Left Diagnostic lists */}
                    <div className="space-y-4">
                      <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest block border-b border-zinc-805 pb-1.5">// TIMEOUT_PIPELINES_LOG</span>
                      <div className="space-y-3">
                        {pipelines.map((pipe) => {
                          const isDiagnosing = diagnosingPipeId === pipe.id || (aiDraftEnabled && agentStore.currentContext?.id === pipe.id && agentStore.copilotState === 'thinking')
                          return (
                            <div key={pipe.id} className="flex justify-between items-center gap-4 p-3 bg-zinc-950/40 border border-zinc-850 rounded-xl">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/10 border border-rose-500/20 text-[9px] font-mono font-bold text-rose-500">TIMEOUT</span>
                                <span className="text-xs font-mono text-rose-400 shrink-0">#{pipe.id}</span>
                                <span className="text-xs text-zinc-300 truncate">{pipe.title}</span>
                              </div>
                              {aiDraftEnabled && (
                              <button
                                onClick={() => handleDiagnose(pipe)}
                                disabled={isDiagnosing}
                                className="flex items-center gap-1.5 py-1.5 px-3 rounded-lg bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 font-mono text-[10px] font-semibold border border-emerald-500/20 transition-all cursor-pointer shrink-0 disabled:opacity-50"
                              >
                                {isDiagnosing ? (
                                  <Loader2 size={12} className="animate-spin" />
                                ) : (
                                  <Zap size={12} />
                                )}
                                <span>{locale === 'zh-CN' ? '诊断分析' : 'DIAGNOSE'}</span>
                              </button>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    {/* Right AI suggested cases */}
                    <div className="space-y-4">
                      <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest block border-b border-zinc-805 pb-1.5">// AI_RECOMMENDED_CASES</span>
                      <div className="space-y-2.5">
                        {qaData.aiTestQueue.length === 0 ? (
                          <div className="text-xs font-mono text-zinc-400">No suggestions pending.</div>
                        ) : (
                          qaData.aiTestQueue.map((item) => (
                            <div key={item.id} className="flex justify-between items-center gap-4 p-3 bg-zinc-950/20 border border-zinc-850/60 rounded-xl">
                              <div className="flex flex-col gap-1 min-w-0">
                                <span className="text-xs text-zinc-200 truncate font-semibold">{item.suggestedCase}</span>
                                <span className="text-[9px] font-mono text-zinc-400">CONFIDENCE: {(item.confidence * 100).toFixed(0)}%</span>
                              </div>
                              <button
                                onClick={() => handleAdoptCase(item.id)}
                                className="py-1 px-2.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[10px] font-semibold border-none transition-all cursor-pointer shrink-0"
                              >
                                {locale === 'zh-CN' ? '采纳' : 'ADOPT'}
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="text-zinc-400 font-mono text-xs">No dashboard data available...</div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOverride}
        title={locale === 'zh-CN' ? '确认强制通过' : 'Confirm Override'}
        message={
          locale === 'zh-CN'
            ? '⚠️ 确定要强制签发 Release 准入豁免证书吗？此操作将绕过发布门禁拦截，将门禁状态置为 PASS。'
            : '⚠️ Override the release gate? This will bypass the blocking issues and set the gate decision to PASS.'
        }
        variant="danger"
        confirmText={locale === 'zh-CN' ? '强制通过' : 'Override'}
        onConfirm={() => {
          setConfirmOverride(false)
          handleOverrideGate()
        }}
        onCancel={() => setConfirmOverride(false)}
      />
    </div>
  )
}
export default QAWorkbench
