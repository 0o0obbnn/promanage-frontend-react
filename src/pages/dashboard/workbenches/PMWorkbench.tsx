/* eslint-disable @typescript-eslint/no-unused-vars, react-hooks/exhaustive-deps, @typescript-eslint/no-explicit-any */
import React, { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import {
  Fullscreen,
  Bot,
  AlertTriangle,
  Info,
  CheckCircle,
  RefreshCw,
  Key,
  Terminal,
  BarChart2,
  Shield,
  Plus,
  Play,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Activity,
  Check,
  ChevronUp,
  ChevronDown,
  X
} from 'lucide-react'
import { useCopilotStore } from '@/stores/useCopilotStore'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import { changeApi } from '@/api/modules/change'
import { BentoCell } from '../components/BentoCell'
import { MetricValue } from '../components/MetricValue'
import { CyberProgress } from '../components/CyberProgress'
import { toast } from 'sonner'
import { AIDraftOverlay } from '../components/AIDraftOverlay/AIDraftOverlay'
import { AIDraftButton } from '../components/AIDraftOverlay/AIDraftButton'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

export const PMWorkbench = () => {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const aiDraftEnabled = useFeatureFlag('AI_DRAFT')
  const agentStore = useCopilotStore()
  const workspaceStore = useWorkspaceStore()

  const [agentInput, setAgentInput] = useState('')
  const [approvingId, setApprovingId] = useState<string | null>(null)
  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const [confirmApproval, setConfirmApproval] = useState<{ type: 'approve' | 'reject'; id: string } | null>(null)

  // Drag and drop ordering of widgets
  const [cardOrder, setCardOrder] = useState<string[]>(['pm-projects', 'pm-health', 'pm-changes', 'pm-activities'])
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null)

  useEffect(() => {
    // Load initial workspace data
    workspaceStore.fetchPersonalizedCards()
    workspaceStore.fetchPendingActions()
    workspaceStore.fetchActivityStream()
  }, [])

  // Resolve card ordering
  const orderedCards = useMemo(() => {
    const cardsMap = new Map(workspaceStore.cards.map((c) => [c.id, c]))
    // Return ordered list based on cardOrder
    return cardOrder
      .map((id) => cardsMap.get(id))
      .filter((c): c is Exclude<typeof c, undefined> => !!c)
  }, [workspaceStore.cards, cardOrder])

  // Telemetry items
  const apiLatency = 24
  const infraLoad = 78.2
  const activeNodesCurrent = 142
  const activeNodesMax = 150

  const sparklineHeights = ['40%', '55%', '45%', '70%', '65%', '85%', '75%', '90%', '95%', '80%', '100%', '85%']

  const activities = useMemo(() => {
    const stream = workspaceStore.activityStream || []
    return stream.map((n) => ({
      id: n.id,
      type: n.type ? n.type.toLowerCase() : 'notification',
      user: n.sender?.name || 'System',
      action: n.title || '',
      target: n.content || '',
      time: n.createdAt
    }))
  }, [workspaceStore.activityStream])

  const approvals = useMemo(() => {
    const items = workspaceStore.pendingActions?.pendingApprovals || []
    return items.map((item) => ({
      id: String(item.id),
      type: item.type === 'CHANGE_REQUEST' ? 'Budget Revision' : item.type,
      desc: item.title,
      from: 'Operator',
      time: item.createdAt,
      projectId: String(item.projectId || '')
    }))
  }, [workspaceStore.pendingActions])

  const doApprove = async (id: string) => {
    setApprovingId(id)
    try {
      await changeApi.approve(Number(id), { status: 'APPROVED', comment: 'Approved via workspace' })
      toast.success(locale === 'zh-CN' ? '已同意' : 'Approved')
      await workspaceStore.fetchPendingActions()
    } catch (error) {
      toast.error(locale === 'zh-CN' ? '审批操作失败' : 'Approval failed')
    } finally {
      setApprovingId(null)
    }
  }

  const doReject = async (id: string) => {
    setRejectingId(id)
    try {
      await changeApi.approve(Number(id), { status: 'REJECTED', comment: 'Rejected via workspace' })
      toast.warning(locale === 'zh-CN' ? '已拒绝' : 'Denied')
      await workspaceStore.fetchPendingActions()
    } catch (error) {
      toast.error(locale === 'zh-CN' ? '拒绝操作失败' : 'Reject failed')
    } finally {
      setRejectingId(null)
    }
  }

  const handleReviewAll = () => {
    toast.info(locale === 'zh-CN' ? '查看所有待审批项' : 'Review all approvals')
  }

  const handleAutomate = () => {
    toast.info(locale === 'zh-CN' ? '正在自动解决...' : 'Automating resolution...')
  }

  const handleAdd = () => {
    toast.info(locale === 'zh-CN' ? '添加新项目' : 'Add new item')
  }

  const sendToAgent = () => {
    if (!aiDraftEnabled) return
    if (!agentInput.trim()) return
    agentStore.sendMessage(agentInput)
    setAgentInput('')
  }

  const translateTime = (time: string) => {
    if (locale === 'zh-CN') {
      return time.replace('h ago', '小时前')
    }
    return time
  }

  const translateApprovalType = (type: string) => {
    if (locale === 'zh-CN') {
      if (type === 'Budget Revision') return '预算调整'
      if (type === 'Resource Allocation') return '资源分配'
      if (type === 'Architecture Sign-off') return '架构签署'
    }
    return type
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
    <div className="space-y-6 w-full text-zinc-100" data-role="project-manager">
      <h1 className="sr-only">{locale === 'zh-CN' ? '项目经理工作台' : 'Project Manager Workbench'}</h1>
      {/* Telemetry Strips (Full Width) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="flex items-center gap-3 bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-4 shadow-md">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
          <div>
            <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
              {locale === 'zh-CN' ? 'API 延迟' : 'API Latency'}
            </div>
            <div className="text-sm font-semibold mt-0.5">
              24ms <span className="text-emerald-500 text-xs ml-1">(-2%)</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-4 shadow-md">
          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shadow-[0_0_8px_rgba(245,158,11,0.5)]" />
          <div>
            <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
              {locale === 'zh-CN' ? '基础设施负载' : 'Infra Load'}
            </div>
            <div className="text-sm font-semibold mt-0.5">
              78.2% <span className="text-amber-500 text-xs ml-1">(+5%)</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-4 shadow-md">
          <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse shadow-[0_0_8px_rgba(99,102,241,0.5)]" />
          <div>
            <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
              {locale === 'zh-CN' ? '活跃节点' : 'Active Nodes'}
            </div>
            <div className="text-sm font-semibold mt-0.5">
              {activeNodesCurrent}/{activeNodesMax}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-4 shadow-md">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
          <div>
            <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
              {locale === 'zh-CN' ? '安全性' : 'Security'}
            </div>
            <div className="text-sm font-semibold mt-0.5 text-emerald-400">
              {locale === 'zh-CN' ? '已加密' : 'Encrypted'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Velocity & CoPilot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* System Velocity Graph (8 cols) */}
        <BentoCell
          title={locale === 'zh-CN' ? '系统开发速率' : 'System Velocity'}
          subtitle={locale === 'zh-CN' ? '每日完成任务数: 42.8' : 'Tasks per day: 42.8'}
          className="lg:col-span-8 h-[340px]"
          extra={
            <button className="text-zinc-400 hover:text-indigo-400 p-1.5 rounded-lg transition-colors border-none bg-transparent cursor-pointer">
              <Fullscreen size={16} />
            </button>
          }
        >
          <div className="flex-1 flex items-end justify-between gap-2.5 h-full mt-4 pb-2">
            {sparklineHeights.map((h, i) => (
              <div
                key={i}
                className={`flex-1 rounded-t transition-all duration-500 ${
                  i >= 7 ? 'bg-emerald-500/80 hover:bg-emerald-400' : 'bg-zinc-800 hover:bg-zinc-700'
                }`}
                style={{ height: h }}
                title={`Value: ${h}`}
              />
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-zinc-800/80 pt-3 text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
            <span>{locale === 'zh-CN' ? '10月1日' : 'OCT 01'}</span>
            <span>{locale === 'zh-CN' ? '10月12日' : 'OCT 12'}</span>
            <span>
              {locale === 'zh-CN'
                ? `10月24日 (当前)`
                : `OCT 24 (CURRENT)`}
            </span>
          </div>
        </BentoCell>

        {/* AI Copilot Cell (4 cols) */}
        <BentoCell
          className="lg:col-span-4 h-[340px] relative overflow-hidden"
          title={
            <div className="flex items-center gap-2">
              <span className="p-1 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-indigo-400">
                <Bot size={16} />
              </span>
              <span className="text-zinc-400 font-mono text-xs uppercase tracking-wider">
                {locale === 'zh-CN' ? 'AI 智能助手' : 'AI Copilot'}
              </span>
            </div>
          }
        >
          <div className="flex-1 flex flex-col justify-between h-full pt-2">
            <div>
              <p className="text-sm font-semibold text-zinc-100 leading-snug">
                {locale === 'zh-CN' ? '智能防错与效率提升建议' : 'Prevent errors & boost efficiency'}
              </p>
              <div className="mt-3 bg-zinc-950/50 border border-zinc-800 rounded-xl p-4 text-xs text-zinc-400 leading-relaxed font-mono">
                {locale === 'zh-CN'
                  ? '发现并行爆炸瓶颈：“阿伟”名下有 4 个并行高优任务，预计下周可能造成交付延宕。'
                  : 'Parallel Explosion detected: "Arwei" is assigned to 4 high-priority tasks, causing delivery bottleneck next week.'}
              </div>
            </div>
            <button
              onClick={handleAutomate}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs border-none cursor-pointer transition-all shadow-lg shadow-indigo-600/10 hover:shadow-indigo-600/20"
            >
              <Activity size={14} />
              <span>{locale === 'zh-CN' ? '一键指派/均衡负载' : 'Rebalance Load'}</span>
            </button>
          </div>
        </BentoCell>
      </div>

      {/* Dynamic Sortable Cards Section */}
      <div className="space-y-4">
        <div className="border-l-2 border-indigo-500 pl-3">
          <h2 className="font-mono text-sm text-zinc-400 uppercase tracking-wider">
            {locale === 'zh-CN' ? '个性化工作台卡片' : 'Personalized Widgets'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {orderedCards.map((card, cardIndex) => {
            const isDragged = card.id === draggedCardId

            return (
              <motion.div
                key={card.id}
                layout
                transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                draggable
                onDragStart={() => handleDragStart(card.id)}
                onDragOver={(e) => handleDragOver(e, card.id)}
                onDragEnd={handleDragEnd}
                className={`bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 shadow-xl transition-[border-color,opacity] duration-200 relative ${
                  isDragged ? 'opacity-30 border-dashed border-indigo-500' : 'hover:border-zinc-700/80 cursor-grab active:cursor-grabbing'
                }`}
              >
                {/* L corners glow visual */}
                <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-indigo-500/50 rounded-tl-lg" />
                <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-indigo-500/50 rounded-br-lg" />

                {/* C4 (WCAG 2.1.1): 键盘可达的上移/下移按钮,替代鼠标拖拽排序 */}
                <div className="absolute top-2 right-2 flex gap-0.5">
                  <button
                    type="button"
                    className="p-1 rounded bg-zinc-800/60 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    aria-label="上移卡片"
                    disabled={cardIndex === 0}
                    onClick={() => moveCard(card.id, -1)}
                  >
                    <ChevronUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="p-1 rounded bg-zinc-800/60 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    aria-label="下移卡片"
                    disabled={cardIndex === orderedCards.length - 1}
                    onClick={() => moveCard(card.id, 1)}
                  >
                    <ChevronDown size={14} />
                  </button>
                </div>

                {card.id === 'pm-projects' && (
                  <MetricValue
                    label={locale === 'zh-CN' ? '活跃项目' : 'Active Projects'}
                    value={card.config?.value || (locale === 'zh-CN' ? '08 活跃' : '08_ACTIVE')}
                    trend={{ value: '12% WoW', direction: 'up' }}
                    icon={<Activity size={14} />}
                  />
                )}

                {card.id === 'pm-health' && (
                  <MetricValue
                    label={locale === 'zh-CN' ? '项目健康度' : 'Project Health'}
                    value={card.config?.value || '94%'}
                    trend={{ value: 'Stable', direction: 'neutral' }}
                    icon={<CheckCircle size={14} />}
                  />
                )}

                {card.id === 'pm-changes' && (
                  <MetricValue
                    label={locale === 'zh-CN' ? '待审批变更' : 'Pending Changes'}
                    value={card.config?.value || (locale === 'zh-CN' ? '05 待决' : '05_PENDING')}
                    trend={{ value: 'Urgent', direction: 'down' }}
                    icon={<AlertTriangle size={14} />}
                  />
                )}

                {card.id === 'pm-activities' && (
                  <div className="flex flex-col h-full justify-between gap-3 select-none">
                    <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
                      {locale === 'zh-CN' ? '最近项目动态' : 'Recent Activities'}
                    </span>
                    <div className="space-y-2 max-h-[120px] overflow-y-auto pr-1">
                      {activities.slice(0, 3).map((act: any) => (
                        <div key={act.id} className="flex items-center justify-between gap-2 text-[10px] font-mono border-b border-zinc-800/40 pb-1.5 last:border-0 last:pb-0">
                          <div className="truncate text-zinc-400">
                            <span className="text-zinc-300 font-semibold mr-1">{act.user}</span>
                            <span>{act.action}</span>
                            <span className="text-indigo-400 ml-1">{act.target}</span>
                          </div>
                          <span className="text-zinc-400 shrink-0">{act.time.slice(11, 16)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Project Risks (4 cols each) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="group bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-rose-500" />
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-mono text-rose-400 uppercase tracking-wider">
                {locale === 'zh-CN' ? '高危风险' : 'Critical Risk'}
              </span>
              <h2 className="text-base font-semibold text-zinc-100 mt-1">Project Xenon</h2>
            </div>
            <span className="text-rose-500 p-1.5 bg-rose-500/10 border border-rose-500/20 rounded-lg">
              <AlertTriangle size={14} />
            </span>
          </div>
          <div className="mt-4">
            <CyberProgress value={64} label={locale === 'zh-CN' ? '完成进度' : 'Completion'} color="rose" />
          </div>
          <div className="flex items-center justify-between mt-4 border-t border-zinc-850 pt-3">
            <div className="flex -space-x-1.5">
              <div className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center text-[8px] font-bold ring-2 ring-zinc-950">MA</div>
              <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center text-[8px] font-bold ring-2 ring-zinc-950">SC</div>
              <div className="w-5 h-5 rounded-full bg-zinc-800 flex items-center justify-center text-[8px] font-bold ring-2 ring-zinc-950 text-zinc-400">+4</div>
            </div>
            <span className="text-[9px] font-mono text-zinc-400">
              {locale === 'zh-CN' ? '4分钟前更新' : 'Updated 4m ago'}
            </span>
          </div>
        </div>

        <div className="group bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-amber-500" />
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-mono text-amber-400 uppercase tracking-wider">
                {locale === 'zh-CN' ? '中度风险' : 'Moderate Risk'}
              </span>
              <h2 className="text-base font-semibold text-zinc-100 mt-1">Quantum Leap</h2>
            </div>
            <span className="text-amber-500 p-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <Info size={14} />
            </span>
          </div>
          <div className="mt-4">
            <CyberProgress value={88} label={locale === 'zh-CN' ? '完成进度' : 'Completion'} color="amber" />
          </div>
          <div className="flex items-center justify-between mt-4 border-t border-zinc-850 pt-3">
            <div className="flex -space-x-1.5">
              <div className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center text-[8px] font-bold ring-2 ring-zinc-950">JL</div>
              <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center text-[8px] font-bold ring-2 ring-zinc-950">AK</div>
            </div>
            <span className="text-[9px] font-mono text-zinc-400">
              {locale === 'zh-CN' ? '1小时前更新' : 'Updated 1h ago'}
            </span>
          </div>
        </div>

        <div className="group bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">
                {locale === 'zh-CN' ? '健康运转' : 'Stable'}
              </span>
              <h2 className="text-base font-semibold text-zinc-100 mt-1">Project Argon</h2>
            </div>
            <span className="text-emerald-500 p-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
              <CheckCircle size={14} />
            </span>
          </div>
          <div className="mt-4">
            <CyberProgress value={42} label={locale === 'zh-CN' ? '完成进度' : 'Completion'} color="emerald" />
          </div>
          <div className="flex items-center justify-between mt-4 border-t border-zinc-850 pt-3">
            <div className="flex -space-x-1.5">
              <div className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center text-[8px] font-bold ring-2 ring-zinc-950">DR</div>
            </div>
            <span className="text-[9px] font-mono text-zinc-400">
              {locale === 'zh-CN' ? '2小时前更新' : 'Updated 2h ago'}
            </span>
          </div>
        </div>
      </div>

      {/* Dynamic Approvals & Telemetry Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Approvals */}
        <BentoCell
          title={locale === 'zh-CN' ? '待办审批列表' : 'Pending Approvals'}
          extra={
            <button
              onClick={handleReviewAll}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-mono font-semibold transition-colors border-none bg-transparent cursor-pointer"
            >
              {locale === 'zh-CN' ? `查看所有 (${approvals.length})` : `REVIEW ALL (${approvals.length})`}
            </button>
          }
        >
          <div className="space-y-3 mt-2">
            {approvals.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-zinc-400 text-xs">
                <CheckCircle size={24} className="text-emerald-500/50 mb-2" />
                <span>{locale === 'zh-CN' ? '没有等待审批的变更' : 'No pending approvals'}</span>
              </div>
            ) : (
              approvals.map((app) => {
                const isBudget = app.type === 'Budget Revision'
                return (
                  <div
                    key={app.id}
                    className={`flex items-center justify-between gap-4 p-3 bg-zinc-950/40 border border-zinc-850 rounded-xl transition-all ${
                      isBudget ? 'border-l-2 border-l-rose-500 bg-rose-500/5' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${isBudget ? 'bg-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]' : 'bg-zinc-600'}`} />
                      <div>
                        <h3 className="text-xs font-semibold text-zinc-200">
                          {translateApprovalType(app.type)}: {app.desc}
                        </h3>
                        <p className="text-[10px] text-zinc-400 mt-0.5">
                          {locale === 'zh-CN'
                            ? `由 Operator 在 ${translateTime(app.time)} 提交`
                            : `Requested by Operator, ${translateTime(app.time)}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isBudget ? (
                        <>
                          <button
                            onClick={() => setConfirmApproval({ type: 'reject', id: app.id })}
                            disabled={rejectingId === app.id || approvingId === app.id}
                            className="p-1 px-2.5 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-[10px] font-semibold transition-all cursor-pointer bg-transparent disabled:opacity-50"
                          >
                            {rejectingId === app.id ? <RefreshCw size={10} className="animate-spin" /> : (locale === 'zh-CN' ? '拒绝' : 'Deny')}
                          </button>
                          <button
                            onClick={() => setConfirmApproval({ type: 'approve', id: app.id })}
                            disabled={approvingId === app.id || rejectingId === app.id}
                            className="p-1 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-semibold transition-all border-none cursor-pointer disabled:opacity-50"
                          >
                            {approvingId === app.id ? <RefreshCw size={10} className="animate-spin" /> : (locale === 'zh-CN' ? '通过' : 'Approve')}
                          </button>
                        </>
                      ) : (
                        <button className="p-1 px-2.5 rounded-lg border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200 text-[10px] font-semibold transition-all cursor-pointer bg-transparent">
                          {locale === 'zh-CN' ? '查看' : 'View'}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </BentoCell>

        {/* Real-time Telemetry logs */}
        <BentoCell title={locale === 'zh-CN' ? '实时事件流' : 'Real-time Telemetry'}>
          <div className="space-y-4 mt-2">
            <div className="flex gap-3 items-start p-3 bg-zinc-950/40 border border-zinc-850 rounded-xl">
              <span className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-indigo-400 shrink-0">
                <RefreshCw size={14} className="animate-spin" />
              </span>
              <div>
                <h3 className="text-xs font-semibold text-zinc-200">
                  {locale === 'zh-CN' ? '核心数据库同步成功' : 'Database Sync Completed'}
                </h3>
                <p className="text-[10px] text-zinc-400 mt-0.5 leading-relaxed">
                  {locale === 'zh-CN'
                    ? '已成功从 HERMES 中继同步了 12 个项目活动记录'
                    : 'Successfully synchronized 12 project activities from HERMES relay.'}
                </p>
                <span className="text-[9px] font-mono text-zinc-400 block mt-1">12:44:02 GMT+0</span>
              </div>
            </div>

            <div className="flex gap-3 items-start p-3 bg-zinc-950/40 border border-zinc-850 rounded-xl">
              <span className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-400 shrink-0">
                <Key size={14} />
              </span>
              <div>
                <h3 className="text-xs font-semibold text-zinc-200">
                  {locale === 'zh-CN' ? '授权密钥轮换完成' : 'Key Rotation Initiated'}
                </h3>
                <p className="text-[10px] text-zinc-400 mt-0.5 leading-relaxed">
                  {locale === 'zh-CN'
                    ? '根据零信任合规性协议，成功执行了 JWT 验证私钥轮换'
                    : 'Zero-Trust compliance protocol successfully rotated validation signing keys.'}
                </p>
                <span className="text-[9px] font-mono text-zinc-400 block mt-1">11:15:20 GMT+0</span>
              </div>
            </div>
          </div>
        </BentoCell>
      </div>

      {/* Bottom Command Dock */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-xl">
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
            <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest">SYS_ACTIVE</span>
          </div>
          <div className="w-[1px] h-4 bg-zinc-800" />
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-1.5 py-1 px-2.5 rounded-lg border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200 text-xs font-medium cursor-pointer transition-all bg-transparent">
              <Terminal size={12} />
              <span>{locale === 'zh-CN' ? '终端' : 'Terminal'}</span>
            </button>
            <button className="flex items-center gap-1.5 py-1 px-2.5 rounded-lg border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200 text-xs font-medium cursor-pointer transition-all bg-transparent">
              <BarChart2 size={12} />
              <span>{locale === 'zh-CN' ? '指标' : 'Metrics'}</span>
            </button>
            <button className="flex items-center gap-1.5 py-1 px-2.5 rounded-lg border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200 text-xs font-medium cursor-pointer transition-all bg-transparent">
              <AlertTriangle size={12} />
              <span>{locale === 'zh-CN' ? '事件' : 'Incidents'}</span>
            </button>
          </div>
        </div>

        {aiDraftEnabled && (
        <div className="flex-1 flex items-center justify-center gap-2 w-full max-w-lg relative">
          <span className="absolute left-3.5 text-zinc-400 font-mono text-sm">/</span>
          <input
            value={agentInput}
            onChange={(e) => setAgentInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendToAgent()}
            type="text"
            className="w-full pl-7 pr-12 py-2 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-zinc-700 text-zinc-100 text-xs font-mono placeholder-zinc-600 focus:outline-none transition-all"
            placeholder={
              locale === 'zh-CN' ? '输入命令（例如 /deploy-xenon）' : 'Type a command (e.g. /deploy-xenon)'
            }
          />
          <span className="absolute right-3 py-0.5 px-1.5 bg-zinc-900 border border-zinc-850 rounded text-[9px] text-zinc-400 font-mono select-none font-semibold">
            ⌘K
          </span>
        </div>
        )}

        <div className="flex items-center gap-2 shrink-0">
          <button className="flex items-center gap-1.5 py-1 px-2.5 rounded-lg border border-zinc-800 hover:border-indigo-500/30 hover:text-indigo-400 text-zinc-400 text-xs font-medium cursor-pointer transition-all bg-transparent">
            <Shield size={12} />
            <span>{locale === 'zh-CN' ? '管理员' : 'Admin'}</span>
          </button>
          <button
            onClick={handleAdd}
            className="w-7 h-7 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center border-none cursor-pointer transition-all shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20"
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      {aiDraftEnabled && (
        <>
          <AIDraftOverlay />
          <AIDraftButton />
        </>
      )}

      <ConfirmDialog
        open={!!confirmApproval}
        title={confirmApproval?.type === 'approve' ? '确认通过' : '确认驳回'}
        message={confirmApproval?.type === 'approve' ? '确定要通过此审批吗？' : '确定要驳回此审批吗？'}
        variant={confirmApproval?.type === 'reject' ? 'danger' : 'default'}
        confirmText={confirmApproval?.type === 'approve' ? '通过' : '驳回'}
        onConfirm={() => {
          if (confirmApproval?.type === 'approve') doApprove(confirmApproval.id)
          else if (confirmApproval?.type === 'reject') doReject(confirmApproval.id)
          setConfirmApproval(null)
        }}
        onCancel={() => setConfirmApproval(null)}
      />
    </div>
  )
}
export default PMWorkbench
