import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Calendar,
  MessageSquare,
  AlertCircle,
  ThumbsUp,
  RefreshCw,
  Loader2,
  Activity
} from 'lucide-react'
import { getCustomerHealth } from '@/api/modules/dashboard'
import type { CustomerHealth } from '@/types/dashboard'
import { toast } from 'sonner'
import dayjs from 'dayjs'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

const buildMockData = (t: (k: string) => string): CustomerHealth => ({
  projects: [
    {
      id: 1,
      name: t('views.dashboard.extCustomerWorkbench.mockProjectName'),
      healthScore: 88,
      milestones: [
        { name: t('views.dashboard.extCustomerWorkbench.mockMilestone1'), dueAt: '2026-05-10', status: 'completed', progress: 100 },
        { name: t('views.dashboard.extCustomerWorkbench.mockMilestone2'), dueAt: '2026-05-25', status: 'completed', progress: 100 },
        { name: t('views.dashboard.extCustomerWorkbench.mockMilestone3'), dueAt: '2026-06-15', status: 'in-progress', progress: 75 },
        { name: t('views.dashboard.extCustomerWorkbench.mockMilestone4'), dueAt: '2026-06-30', status: 'in-progress', progress: 15 }
      ],
      pendingAcceptance: [
        {
          changeId: 101,
          summary: t('views.dashboard.extCustomerWorkbench.mockChange1'),
          submittedAt: '2026-06-10T08:30:00Z',
          requiresDecision: true
        },
        {
          changeId: 102,
          summary: t('views.dashboard.extCustomerWorkbench.mockChange2'),
          submittedAt: '2026-06-11T02:15:00Z',
          requiresDecision: true
        }
      ]
    }
  ],
  feedbackHistory: [
    {
      id: 1,
      topic: t('views.dashboard.extCustomerWorkbench.mockFeedback1'),
      submittedAt: '2026-06-08T10:00:00Z',
      resolvedAt: '2026-06-09T16:30:00Z'
    },
    {
      id: 2,
      topic: t('views.dashboard.extCustomerWorkbench.mockFeedback2'),
      submittedAt: '2026-06-10T14:20:00Z'
    }
  ]
})

export const ExtCustomerWorkbench = () => {
  const { t } = useTranslation()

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
        setData(buildMockData(t))
      }
    } catch {
      console.warn('Backend API getCustomerHealth failed, loading offline mock data.')
      setData(buildMockData(t))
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
      toast.success(t('views.dashboard.extCustomerWorkbench.approveSuccess'))
    } else {
      toast.warning(t('views.dashboard.extCustomerWorkbench.rejectSuccess'))
    }
  }

  return (
    <div className="space-y-6 w-full text-zinc-100" data-role="external-customer">
      {/* Header Block */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-zinc-800/80 pb-4 gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-[10px] font-mono text-amber-400 tracking-wider">
            EXTERNAL_CUSTOMER_PORTAL // {t('views.dashboard.extCustomerWorkbench.badge')}
          </span>
          <h1 className="text-2xl font-semibold font-serif tracking-tight text-zinc-100 mt-2">
            {t('views.dashboard.extCustomerWorkbench.title')}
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
            {t('views.dashboard.extCustomerWorkbench.loading')}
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
                      {proj.name} — {t('views.dashboard.extCustomerWorkbench.projectMetrics')}
                    </h2>
                  </div>
                  <Activity className="text-zinc-400" size={18} />
                </div>

                {/* Health Score Gauge */}
                <div className="flex flex-col sm:flex-row items-center gap-6 bg-zinc-950/40 border border-zinc-850 p-4 rounded-xl">
                  <div className="flex flex-col items-center sm:items-start shrink-0 sm:border-r sm:border-zinc-850 sm:pr-6 min-w-[140px]">
                    <span className="text-[9px] font-mono text-zinc-400">
                      HEALTH_SCORE / {t('views.dashboard.extCustomerWorkbench.coopHealth')}
                    </span>
                    <span className={`text-4xl font-bold font-mono tracking-tight mt-1 ${getHealthTextClass(proj.healthScore)}`}>
                      {proj.healthScore}
                    </span>
                  </div>
                  <div className="flex-1 text-center sm:text-left space-y-1">
                    {proj.healthScore >= 80 ? (
                      <p className="text-emerald-400 font-bold text-xs">● {t('views.dashboard.extCustomerWorkbench.healthOptimal')}</p>
                    ) : proj.healthScore >= 60 ? (
                      <p className="text-amber-400 font-bold text-xs">● {t('views.dashboard.extCustomerWorkbench.healthMinor')}</p>
                    ) : (
                      <p className="text-red-400 font-bold text-xs">● {t('views.dashboard.extCustomerWorkbench.healthOffTrack')}</p>
                    )}
                    <p className="text-[11px] text-zinc-400 leading-normal">
                      {t('views.dashboard.extCustomerWorkbench.healthIndexDesc')}
                    </p>
                  </div>
                </div>

                {/* Milestone Timelines */}
                <div className="space-y-3">
                  <span className="text-[10px] font-mono text-amber-400 block tracking-wider">
                    // DELIV_MILESTONES / {t('views.dashboard.extCustomerWorkbench.milestones')}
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
                                ? t('views.dashboard.extCustomerWorkbench.delivered')
                                : t('views.dashboard.extCustomerWorkbench.inProgress')}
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
                            <span>{t('views.dashboard.extCustomerWorkbench.dueDate')}: {m.dueAt}</span>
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
                    {t('views.dashboard.extCustomerWorkbench.pendingChangeApprovals')}
                  </h2>
                </div>
                <ThumbsUp className="text-zinc-400" size={18} />
              </div>

              <div className="space-y-4">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {t('views.dashboard.extCustomerWorkbench.pendingDesc')}
                </p>

                <div className="space-y-3">
                  {data.projects.every(p => p.pendingAcceptance.length === 0) ? (
                    <div className="text-center py-6 text-xs font-mono text-zinc-400">
                      {t('views.dashboard.extCustomerWorkbench.noPendingChanges')}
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
                              {t('views.dashboard.extCustomerWorkbench.submittedDate')}: {formatDate(item.submittedAt)}
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-1.5 border-t border-zinc-900/60">
                            <button
                              onClick={() => setConfirmDecision({ projId: proj.id, changeId: item.changeId, action: 'reject' })}
                              className="py-1 px-3.5 rounded-lg border border-red-500/30 hover:border-red-500 hover:bg-red-500/10 text-red-400 font-mono text-[10px] font-semibold transition-all cursor-pointer"
                            >
                              {t('views.dashboard.extCustomerWorkbench.rejectChange')}
                            </button>
                            <button
                              onClick={() => setConfirmDecision({ projId: proj.id, changeId: item.changeId, action: 'approve' })}
                              className="py-1 px-3.5 rounded-lg bg-amber-500 hover:bg-amber-600 border border-amber-500 text-zinc-950 font-mono text-[10px] font-bold shadow-lg shadow-amber-500/10 transition-all cursor-pointer"
                            >
                              {t('views.dashboard.extCustomerWorkbench.confirmApprove')}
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
                    {t('views.dashboard.extCustomerWorkbench.feedbackHistory')}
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
                          ? t('views.dashboard.extCustomerWorkbench.feedbackClosed')
                          : t('views.dashboard.extCustomerWorkbench.feedbackOpen')}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[9px] font-mono text-zinc-400 pt-1.5 border-t border-zinc-900/40">
                      <span>{t('views.dashboard.extCustomerWorkbench.feedbackTime')}: {formatDate(feed.submittedAt)}</span>
                      {feed.resolvedAt && (
                        <span>{t('views.dashboard.extCustomerWorkbench.resolvedTime')}: {formatDate(feed.resolvedAt)}</span>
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
            {t('views.dashboard.extCustomerWorkbench.noData')}
          </span>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDecision}
        title={confirmDecision?.action === 'approve' ? t('views.dashboard.extCustomerWorkbench.confirmApproveTitle') : t('views.dashboard.extCustomerWorkbench.confirmRejectTitle')}
        message={
          confirmDecision?.action === 'approve'
            ? t('views.dashboard.extCustomerWorkbench.confirmApproveMsg')
            : t('views.dashboard.extCustomerWorkbench.confirmRejectMsg')
        }
        variant={confirmDecision?.action === 'reject' ? 'danger' : 'default'}
        confirmText={confirmDecision?.action === 'approve' ? t('views.dashboard.extCustomerWorkbench.approveBtn') : t('views.dashboard.extCustomerWorkbench.rejectBtn')}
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
