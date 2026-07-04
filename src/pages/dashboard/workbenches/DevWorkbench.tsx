/* eslint-disable @typescript-eslint/no-unused-vars, react-hooks/exhaustive-deps */
import React, { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Code,
  Bug,
  GitPullRequest,
  Activity,
  CheckCircle,
  Clock,
  XCircle,
  RefreshCw,
  Terminal as TerminalIcon,
  Play,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Bolt,
  ChevronUp,
  ChevronDown,
  Loader2
} from 'lucide-react'
import { useCopilotStore } from '@/stores/useCopilotStore'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import { getDevTaskFlow } from '@/api/modules/dashboard'
import type { DevTaskFlow } from '@/types/dashboard'
import { BentoCell } from '../components/BentoCell'
import { MetricValue } from '../components/MetricValue'
import { toast } from 'sonner'
import { AIDraftOverlay } from '../components/AIDraftOverlay/AIDraftOverlay'
import { AIDraftButton } from '../components/AIDraftOverlay/AIDraftButton'

export const DevWorkbench = () => {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const aiDraftEnabled = useFeatureFlag('AI_DRAFT')
  const agentStore = useCopilotStore()
  const workspaceStore = useWorkspaceStore()

  const [loading, setLoading] = useState(true)
  const [devData, setDevData] = useState<DevTaskFlow | null>(null)

  // Drag and drop ordering of widgets
  const [cardOrder, setCardOrder] = useState<string[]>(['dev-tasks', 'dev-bugs', 'dev-prs', 'dev-defects'])
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null)

  const fetchDevData = async () => {
    setLoading(true)
    try {
      const res = await getDevTaskFlow()
      setDevData(res)
    } catch (error) {
      toast.error(locale === 'zh-CN' ? '获取开发任务流数据失败' : 'Failed to fetch dev data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDevData()
    workspaceStore.fetchPersonalizedCards()
  }, [])

  // Resolve card ordering
  const orderedCards = useMemo(() => {
    // We have 4 cards in dev layout: dev-tasks, dev-bugs, dev-prs, dev-defects (large)
    // Make a list of them
    const cardsList = [
      { id: 'dev-tasks', size: 'normal' },
      { id: 'dev-bugs', size: 'normal' },
      { id: 'dev-prs', size: 'normal' },
      { id: 'dev-defects', size: 'large' }
    ]
    const cardsMap = new Map(cardsList.map((c) => [c.id, c]))
    return cardOrder
      .map((id) => cardsMap.get(id))
      .filter((c): c is Exclude<typeof c, undefined> => !!c)
  }, [cardOrder])

  const showAgentDemoWarning = (error?: unknown) => {
    toast.warning(error instanceof Error ? error.message : agentStore.agentModeNotice)
  }

  const handleHeal = async (bug: DevTaskFlow['bugList'][number]) => {
    if (!aiDraftEnabled) return
    if (!agentStore.isAgentMockMode) {
      showAgentDemoWarning()
      return
    }
    try {
      toast.info(
        locale === 'zh-CN'
          ? `Demo 模式：正在唤醒自愈 Agent 排查 #${bug.id}`
          : `Demo: Waking up self-healing Agent for #${bug.id}`
      )
      await agentStore.runSelfHeal(String(bug.id), bug.title)
    } catch (error) {
      showAgentDemoWarning(error)
    }
  }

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
    <div className="space-y-6 w-full text-zinc-100" data-role="developer">
      {/* Header Block */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-zinc-800/80 pb-4 gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20 text-[10px] font-mono text-cyan-400 tracking-wider">
            DEV_TACTICAL_MODE // {locale === 'zh-CN' ? '战术协同控制台' : 'TACTICAL SYNC CONSOLE'}
          </span>
          <h1 className="text-2xl font-semibold font-mono tracking-tight text-zinc-100 mt-2">
            OPERATOR WORKBENCH · {locale === 'zh-CN' ? '开发大盘' : 'DEV DASHBOARD'}
          </h1>
        </div>
        {!loading && devData && (
          <div className="flex items-center gap-4 text-xs font-mono text-zinc-400 select-none">
            <div>
              ACTIVE AGENTS:{' '}
              <span className="text-cyan-400 font-bold ml-1">
                {devData.agentConsole.activeAgents}
              </span>
            </div>
            <div className="w-[1px] h-3.5 bg-zinc-800" />
            <div>
              PENDING SUGGESTIONS:{' '}
              <span className="text-amber-500 font-bold ml-1">
                {devData.agentConsole.suggestionsPending}
              </span>
            </div>
          </div>
        )}
      </header>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />
          <span className="text-xs font-mono text-cyan-500">
            {locale === 'zh-CN' ? '正在挂载赛博战术节点，进行网络寻址...' : 'Mounting tactical nodes, resolving routing...'}
          </span>
        </div>
      ) : devData ? (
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
                  isDragged ? 'opacity-30 border-dashed border-cyan-500' : 'hover:border-zinc-700/80 cursor-grab active:cursor-grabbing'
                }`}
              >
                {/* L corner ticks */}
                <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-cyan-500/30 rounded-tl-lg" />
                <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-cyan-500/30 rounded-br-lg" />

                {/* C4 (WCAG 2.1.1): 键盘可达的上移/下移按钮,替代鼠标拖拽排序 */}
                <div className="absolute top-2 right-2 flex gap-0.5 z-10">
                  <button
                    type="button"
                    className="p-1 rounded bg-zinc-800/60 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    aria-label="上移卡片"
                    disabled={cardIndex === 0}
                    onClick={() => moveCard(card.id, -1)}
                  >
                    <ChevronUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="p-1 rounded bg-zinc-800/60 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    aria-label="下移卡片"
                    disabled={cardIndex === orderedCards.length - 1}
                    onClick={() => moveCard(card.id, 1)}
                  >
                    <ChevronDown size={14} />
                  </button>
                </div>

                {card.id === 'dev-tasks' && (
                  <MetricValue
                    label={locale === 'zh-CN' ? '待办任务' : 'Pending Tasks'}
                    value={`${devData.myTasks.length} UNITS`}
                    trend={{ value: `${devData.myTasks.filter(t => t.priority === 'HIGH').length} High`, direction: 'neutral' }}
                    icon={<Code className="text-cyan-400" size={14} />}
                  />
                )}

                {card.id === 'dev-bugs' && (
                  <MetricValue
                    label={locale === 'zh-CN' ? '活跃缺陷' : 'Active Bugs'}
                    value={`${devData.bugList.length} ISSUES`}
                    trend={{ value: 'Self-Heal Active', direction: 'up' }}
                    icon={<Bug className="text-rose-400" size={14} />}
                  />
                )}

                {card.id === 'dev-prs' && (
                  <MetricValue
                    label={locale === 'zh-CN' ? 'PR评审' : 'Pull Requests'}
                    value={`${devData.prQueue.length} ACTIVE`}
                    trend={{ value: 'CI Passing', direction: 'up' }}
                    icon={<GitPullRequest className="text-emerald-400" size={14} />}
                  />
                )}

                {card.id === 'dev-defects' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 select-none mt-2">
                    {/* Left Defects list & my tasks */}
                    <div className="lg:col-span-7 space-y-6">
                      {/* Critical Defects */}
                      <div className="space-y-3">
                        <div className="text-[10px] font-mono text-zinc-400 border-b border-zinc-800/60 pb-1.5 uppercase tracking-wider">
                          // CRITICAL DEFECT QUEUE · {locale === 'zh-CN' ? '严重缺陷队列' : 'CRITICAL DEFECTS'}
                        </div>
                        <div className="space-y-2.5">
                          {devData.bugList.map((bug) => {
                            const isHealing = aiDraftEnabled && agentStore.currentContext?.id === String(bug.id) && agentStore.copilotState === 'thinking'
                            return (
                              <div key={bug.id} className="flex items-center justify-between gap-4 p-3 bg-zinc-950/40 border border-zinc-850 rounded-xl">
                                <div className="flex items-center gap-2">
                                  <span className="px-1.5 py-0.5 rounded bg-rose-500/10 border border-rose-500/20 text-[9px] font-mono font-bold text-rose-500 tracking-wider">FATAL</span>
                                  <span className="text-xs font-mono text-rose-400">#{bug.id}</span>
                                  <span className="text-xs text-zinc-300 truncate max-w-[150px] sm:max-w-[300px]">{bug.title}</span>
                                </div>
                                {aiDraftEnabled && (
                                <button
                                  onClick={() => handleHeal(bug)}
                                  disabled={isHealing}
                                  className="flex items-center gap-1.5 py-1.5 px-3 rounded-lg bg-rose-600/15 hover:bg-rose-600/30 text-rose-400 font-mono text-[10px] font-semibold border border-rose-500/30 transition-all cursor-pointer disabled:opacity-50"
                                >
                                  {isHealing ? (
                                    <Loader2 size={12} className="animate-spin" />
                                  ) : (
                                    <Bolt size={12} />
                                  )}
                                  <span>AUTO HEAL · {locale === 'zh-CN' ? '智能自愈' : 'AUTO HEAL'}</span>
                                </button>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </div>

                      {/* My Tasks */}
                      <div className="space-y-3">
                        <div className="text-[10px] font-mono text-zinc-400 border-b border-zinc-800/60 pb-1.5 uppercase tracking-wider">
                          // MY TASKS · {locale === 'zh-CN' ? '我的工单列表' : 'MY TASKS'}
                        </div>
                        <div className="space-y-2">
                          {devData.myTasks.map((task) => (
                            <div key={task.id} className="flex items-center justify-between p-2.5 bg-zinc-950/20 border-l-2 border-l-cyan-500 border border-zinc-850/40 rounded-r-lg text-xs font-mono">
                              <span className="text-zinc-400">SPRINT-{task.sprintId}</span>
                              <span className="text-zinc-300 flex-1 truncate ml-4 text-left">{task.title}</span>
                              <span className={`font-bold shrink-0 ml-4 ${task.priority === 'HIGH' ? 'text-rose-400' : 'text-cyan-400'}`}>{task.priority}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Right Pipelines & logs */}
                    <div className="lg:col-span-5 space-y-6">
                      <div className="space-y-3">
                        <div className="text-[10px] font-mono text-zinc-400 border-b border-zinc-800/60 pb-1.5 uppercase tracking-wider">
                          // CI_CD PIPELINE · {locale === 'zh-CN' ? '编译与测试流水线' : 'BUILD PIPELINE'}
                        </div>
                        <div className="space-y-2.5">
                          {devData.buildPipeline.map((stage) => (
                            <div key={stage.stage} className="flex items-center justify-between p-2.5 bg-zinc-950/20 border border-zinc-850/60 rounded-xl text-xs font-mono">
                              <div className="flex items-center gap-2">
                                <span className="text-zinc-200">{stage.stage.toUpperCase()}</span>
                                {stage.durationMs && <span className="text-[10px] text-zinc-400">{(stage.durationMs / 1000).toFixed(1)}s</span>}
                              </div>
                              <div className="flex items-center gap-1.5 font-semibold">
                                {stage.status === 'success' && (
                                  <span className="flex items-center gap-1 text-emerald-400"><CheckCircle size={12} /> SUCCESS</span>
                                )}
                                {stage.status === 'running' && (
                                  <span className="flex items-center gap-1 text-cyan-400"><Loader2 size={12} className="animate-spin" /> RUNNING</span>
                                )}
                                {stage.status === 'pending' && (
                                  <span className="flex items-center gap-1 text-zinc-400"><Clock size={12} /> PENDING</span>
                                )}
                                {stage.status === 'failure' && (
                                  <span className="flex items-center gap-1 text-rose-400"><XCircle size={12} /> FAILURE</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Terminal logs simulation */}
                      <div className="bg-zinc-950/60 border border-zinc-850 p-4 rounded-xl font-mono text-[10px] text-zinc-400 leading-relaxed max-h-[120px] overflow-y-auto space-y-1 select-text">
                        <div className="text-cyan-400/80">[SYSTEM] Establish connection to core database ... OK</div>
                        <div>[AUTO_HEAL] Monitoring current files for any white-screen crashes ... ACTIVE</div>
                        <div className="text-emerald-500/80">[INTEGRITY] Unit testing 100% covered. A11y Contrast standards passed.</div>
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
      {aiDraftEnabled && (
        <>
          <AIDraftOverlay />
          <AIDraftButton />
        </>
      )}
    </div>
  )
}
export default DevWorkbench
