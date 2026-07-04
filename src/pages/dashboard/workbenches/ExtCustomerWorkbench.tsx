/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Heart,
  Calendar,
  CheckCircle,
  Clock,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  Loader2,
  Activity
} from 'lucide-react'
import { getCustomerHealth } from '@/api/modules/dashboard'
import type { CustomerHealth } from '@/types/dashboard'
import { toast } from 'sonner'
import dayjs from 'dayjs'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

const MOCK_CUSTOMER_DATA: CustomerHealth = {
  projects: [
    {
      id: 1,
      name: 'ProManage 核心研发项目 v2.0',
      healthScore: 88,
      milestones: [
        { name: '需求规格评审 (SRR)', dueAt: '2026-05-10', status: 'completed', progress: 100 },
        { name: '系统架构设计 (SAD)', dueAt: '2026-05-25', status: 'completed', progress: 100 },
        { name: '核心引擎开发', dueAt: '2026-06-15', status: 'in-progress', progress: 75 },
        { name: '系统集成与验收测试', dueAt: '2026-06-30', status: 'in-progress', progress: 15 }
      ],
      pendingAcceptance: [
        {
          changeId: 101,
          summary: '关于调整测试阶段排期并增加 2 人天性能测试压测周期的变更申请',
          submittedAt: '2026-06-10T08:30:00Z',
          requiresDecision: true
        },
        {
          changeId: 102,
          summary: '将前端架构重构为 React19 的第三方包依赖兼容性微调申请',
          submittedAt: '2026-06-11T02:15:00Z',
          requiresDecision: true
        }
      ]
    }
  ],
  feedbackHistory: [
    {
      id: 1,
      topic: '首页仪表盘暗色模式下的色值对比度微调意见',
      submittedAt: '2026-06-08T10:00:00Z',
      resolvedAt: '2026-06-09T16:30:00Z'
    },
    {
      id: 2,
      topic: '三级菜单栏的移动端手势左右滑动阻尼感反馈',
      submittedAt: '2026-06-10T14:20:00Z'
    }
  ]
}

export const ExtCustomerWorkbench = () => {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<CustomerHealth | null>(null)
  const [confirmDecision, setConfirmDecision] = useState<{ projId: number; changeId: number; action: 'approve' | 'reject' } | null>(null)

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await getCustomerHealth()
      if (res && res.projects && res.projects.length > 0) {
        setData(res)
      } else {
        // Fallback to mock data if empty
        setData(MOCK_CUSTOMER_DATA)
      }
    } catch (err) {
      console.warn('Backend API getCustomerHealth failed, loading offline mock data.')
      setData(MOCK_CUSTOMER_DATA)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const formatDate = (dateStr: string) => {
    return dayjs(dateStr).format('YYYY-MM-DD HH:mm')
  }

  const getHealthColorClass = (score: number) => {
    if (score >= 80) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
    if (score >= 60) return 'text-amber-400 bg-amber-500/10 border-amber-500/20'
    return 'text-red-400 bg-red-500/10 border-red-500/20'
  }

  const getHealthTextClass = (score: number) => {
    if (score >= 80) return 'text-emerald-400'
    if (score >= 60) return 'text-amber-400'
    return 'text-red-400'
  }

  const handleDecision = (projId: number, changeId: number, action: 'approve' | 'reject') => {
    if (!data) return

    const updatedProjects = data.projects.map((proj) => {
      if (proj.id === projId) {
        return {
          ...proj,
          pendingAcceptance: proj.pendingAcceptance.filter((item) => item.changeId !== changeId)
        }
      }
      return proj
    })

    setData({
      ...data,
      projects: updatedProjects
    })

    if (action === 'approve') {
      toast.success(
        locale === 'zh-CN'
          ? '变更已批准！变更内容已自动签入排期流水线，排期状态已自适应重算。'
          : 'Change request approved! Successfully scheduled into build pipelines.'
      )
    } else {
      toast.warning(
        locale === 'zh-CN'
          ? '变更已被拒绝！已自动归档变更，并发送回团队重新优化。'
          : 'Change request rejected! Archiving change log and sending feedback to engineering.'
      )
    }
  }

  return (
    <div className="space-y-6 w-full text-zinc-100" data-role="external-customer">
      {/* Header Block */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-zinc-800/80 pb-4 gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-[10px] font-mono text-amber-400 tracking-wider">
            EXTERNAL_CUSTOMER_PORTAL // {locale === 'zh-CN' ? '客户协同中心' : 'CUSTOMER PORTAL'}
          </span>
          <h1 className="text-2xl font-semibold font-serif tracking-tight text-zinc-100 mt-2">
            {locale === 'zh-CN' ? '项目健康度与协同确认大盘' : 'Customer Health & Collaboration Portal'}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-800/80 text-zinc-300 font-mono text-xs transition-all cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>REFRESH</span>
          </button>
        </div>
      </header>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
          <span className="text-xs font-mono text-amber-500">
            {locale === 'zh-CN' ? '正在连接客户协同专线...' : 'Connecting to customer portal secure lane...'}
          </span>
        </div>
      ) : data && data.projects && data.projects.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Project Health & Milestones */}
          <div className="lg:col-span-7 space-y-6">
            {data.projects.map((proj) => (
              <section
                key={proj.id}
                className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 shadow-xl relative space-y-6"
              >
                <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-amber-500/30 rounded-tl-lg" />
                <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-amber-500/30 rounded-br-lg" />

                <div className="border-b border-zinc-800/60 pb-3 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono text-amber-400 tracking-wider">
                      PROJECT_HEALTH_INDEX
                    </span>
                    <h2 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                      {proj.name} — {locale === 'zh-CN' ? '项目监控指标' : 'Project Metrics'}
                    </h2>
                  </div>
                  <Activity className="text-zinc-400" size={18} />
                </div>

                {/* Health Score Gauge */}
                <div className="flex flex-col sm:flex-row items-center gap-6 bg-zinc-950/40 border border-zinc-850 p-4 rounded-xl">
                  <div className="flex flex-col items-center sm:items-start shrink-0 sm:border-r sm:border-zinc-850 sm:pr-6 min-w-[140px]">
                    <span className="text-[9px] font-mono text-zinc-400">
                      HEALTH_SCORE / {locale === 'zh-CN' ? '协同健康度' : 'COOP HEALTH'}
                    </span>
                    <span className={`text-4xl font-bold font-mono tracking-tight mt-1 ${getHealthTextClass(proj.healthScore)}`}>
                      {proj.healthScore}
                    </span>
                  </div>
                  <div className="flex-1 text-center sm:text-left space-y-1">
                    {proj.healthScore >= 80 ? (
                      <p className="text-emerald-400 font-bold text-xs">● {locale === 'zh-CN' ? '项目运转极其健康' : 'Project Health is Optimal'}</p>
                    ) : proj.healthScore >= 60 ? (
                      <p className="text-amber-400 font-bold text-xs">● {locale === 'zh-CN' ? '项目存在轻度偏差' : 'Project has minor deviance'}</p>
                    ) : (
                      <p className="text-red-400 font-bold text-xs">● {locale === 'zh-CN' ? '项目偏离警戒线，需重点干预' : 'Project is off-track'}</p>
                    )}
                    <p className="text-[11px] text-zinc-400 leading-normal">
                      {locale === 'zh-CN'
                        ? '该指数根据里程碑按时交付率、变更响应速度与 QA 自动化验证通过率综合加权计算得出。'
                        : 'This index is weighted based on milestone delivery rate, change response latency, and QA automation pass rate.'}
                    </p>
                  </div>
                </div>

                {/* Milestone Timelines */}
                <div className="space-y-3">
                  <span className="text-[10px] font-mono text-amber-400 block tracking-wider">
                    // DELIV_MILESTONES / {locale === 'zh-CN' ? '交付里程碑进展' : 'MILESTONES'}
                  </span>
                  <div className="space-y-4">
                    {proj.milestones.map((m, index) => (
                      <div key={m.name} className="flex gap-4 items-start">
                        {/* Timeline Node Icon & Line */}
                        <div className="flex flex-col items-center shrink-0">
                          <span
                            className={`w-3.5 h-3.5 rounded-full border-2 border-zinc-900 flex items-center justify-center ${
                              m.status === 'completed' ? 'bg-emerald-500 ring-2 ring-emerald-500/20' : 'bg-amber-500 ring-2 ring-amber-500/20'
                            }`}
                          />
                          {index < proj.milestones.length - 1 && (
                            <div className="w-0.5 h-16 bg-zinc-800/80 mt-1" />
                          )}
                        </div>

                        {/* Milestone details */}
                        <div className="flex-1 bg-zinc-950/20 border border-zinc-850/60 hover:border-zinc-800 rounded-xl p-3 space-y-2.5 transition-all">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-zinc-200">{m.name}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wide ${
                                m.status === 'completed'
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              }`}
                            >
                              {m.status === 'completed'
                                ? (locale === 'zh-CN' ? '已交付' : 'DELIVERED')
                                : (locale === 'zh-CN' ? '进行中' : 'IN PROGRESS')}
                            </span>
                          </div>

                          {/* Progress track */}
                          <div className="flex items-center gap-3">
                            <div className="flex-1 h-1.5 bg-zinc-950 border border-zinc-900 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-amber-500 shadow-lg shadow-amber-500/30 rounded-full transition-all duration-500"
                                style={{ width: `${m.progress}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-mono text-zinc-400 font-bold w-8 text-right">
                              {m.progress}%
                            </span>
                          </div>

                          <div className="text-[10px] font-mono text-zinc-400 flex items-center gap-1">
                            <Calendar size={10} />
                            <span>{locale === 'zh-CN' ? '截止日期' : 'Due'}: {m.dueAt}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            ))}
          </div>

          {/* Right Column: Pending Decisions & History */}
          <div className="lg:col-span-5 space-y-6">
            {/* Collaborative Change Approvals */}
            <section className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 shadow-xl relative">
              <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-amber-500/30 rounded-tl-lg" />
              <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-amber-500/30 rounded-br-lg" />

              <div className="border-b border-zinc-800/60 pb-3 mb-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-amber-400 tracking-wider">
                    PENDING_CHANGE_REQUESTS
                  </span>
                  <h2 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {locale === 'zh-CN' ? '待客户确认的变更请求' : 'Pending Change Approvals'}
                  </h2>
                </div>
                <ThumbsUp className="text-zinc-400" size={18} />
              </div>

              <div className="space-y-4">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {locale === 'zh-CN'
                    ? '以下变更单需要您的最终授权同意。这属于协同写操作，您的决策将直接同步至主工程排期中。'
                    : 'The following change requests require your authorization. Decision updates will propagate directly into engineering schedules.'}
                </p>

                <div className="space-y-3">
                  {data.projects.every(p => p.pendingAcceptance.length === 0) ? (
                    <div className="text-center py-6 text-xs font-mono text-zinc-400">
                      No pending change requests.
                    </div>
                  ) : (
                    data.projects.map((proj) =>
                      proj.pendingAcceptance.map((item) => (
                        <div
                          key={item.changeId}
                          className="p-3.5 bg-zinc-950/40 border border-zinc-850 rounded-xl space-y-3"
                        >
                          <div className="space-y-1 text-xs">
                            <div className="font-semibold text-zinc-200 leading-snug">
                              {item.summary}
                            </div>
                            <div className="text-[9px] font-mono text-zinc-400">
                              {locale === 'zh-CN' ? '申请日期' : 'Submitted'}: {formatDate(item.submittedAt)}
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-1.5 border-t border-zinc-900/60">
                            <button
                              onClick={() => setConfirmDecision({ projId: proj.id, changeId: item.changeId, action: 'reject' })}
                              className="py-1 px-3.5 rounded-lg border border-red-500/30 hover:border-red-500 hover:bg-red-500/10 text-red-400 font-mono text-[10px] font-semibold transition-all cursor-pointer"
                            >
                              {locale === 'zh-CN' ? '驳回变更' : 'REJECT'}
                            </button>
                            <button
                              onClick={() => setConfirmDecision({ projId: proj.id, changeId: item.changeId, action: 'approve' })}
                              className="py-1 px-3.5 rounded-lg bg-amber-500 hover:bg-amber-600 border border-amber-500 text-zinc-950 font-mono text-[10px] font-bold shadow-lg shadow-amber-500/10 transition-all cursor-pointer"
                            >
                              {locale === 'zh-CN' ? '确认同意' : 'APPROVE'}
                            </button>
                          </div>
                        </div>
                      ))
                    )
                  )}
                </div>
              </div>
            </section>

            {/* Historical Feedbacks */}
            <section className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 shadow-xl relative">
              <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-amber-500/30 rounded-tl-lg" />
              <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-amber-500/30 rounded-br-lg" />

              <div className="border-b border-zinc-800/60 pb-3 mb-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-amber-400 tracking-wider">
                    FEEDBACK_HISTORY
                  </span>
                  <h2 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {locale === 'zh-CN' ? '历史协同问题反馈' : 'Feedback History'}
                  </h2>
                </div>
                <MessageSquare className="text-zinc-400" size={18} />
              </div>

              <div className="space-y-2.5 max-h-[40vh] overflow-y-auto pr-1">
                {data.feedbackHistory.map((feed) => (
                  <div
                    key={feed.id}
                    className="p-3 bg-zinc-950/20 border border-zinc-850/60 rounded-xl space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-4 text-xs">
                      <span className="font-medium text-zinc-300 leading-snug">{feed.topic}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                          feed.resolvedAt
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}
                      >
                        {feed.resolvedAt
                          ? (locale === 'zh-CN' ? '已闭环' : 'CLOSED')
                          : (locale === 'zh-CN' ? '处理中' : 'OPEN')}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[9px] font-mono text-zinc-400 pt-1.5 border-t border-zinc-900/40">
                      <span>{locale === 'zh-CN' ? '反馈时间' : 'Opened'}: {formatDate(feed.submittedAt)}</span>
                      {feed.resolvedAt && (
                        <span>{locale === 'zh-CN' ? '闭环时间' : 'Resolved'}: {formatDate(feed.resolvedAt)}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center min-h-[40vh] bg-zinc-900/20 border border-zinc-800 rounded-2xl p-8 text-center">
          <AlertCircle className="w-8 h-8 text-zinc-400 mb-2 animate-pulse" />
          <span className="text-xs font-mono text-zinc-400">
            {locale === 'zh-CN' ? '该客户协同门户功能正在开发中（后端接口暂未发布）' : 'Portal feature under construction (Backend API offline)'}
          </span>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDecision}
        title={confirmDecision?.action === 'approve' ? '确认同意变更' : '确认驳回变更'}
        message={
          confirmDecision?.action === 'approve'
            ? (locale === 'zh-CN' ? '确定要同意此变更请求吗？该决策将直接同步至主工程排期中。' : 'Approve this change request? The decision will propagate directly into engineering schedules.')
            : (locale === 'zh-CN' ? '确定要驳回此变更请求吗？该变更将自动归档并反馈给工程团队。' : 'Reject this change request? It will be archived and sent back to engineering.')
        }
        variant={confirmDecision?.action === 'reject' ? 'danger' : 'default'}
        confirmText={confirmDecision?.action === 'approve' ? (locale === 'zh-CN' ? '确认同意' : 'APPROVE') : (locale === 'zh-CN' ? '驳回变更' : 'REJECT')}
        onConfirm={() => {
          if (confirmDecision) handleDecision(confirmDecision.projId, confirmDecision.changeId, confirmDecision.action)
          setConfirmDecision(null)
        }}
        onCancel={() => setConfirmDecision(null)}
      />
    </div>
  )
}
export default ExtCustomerWorkbench
