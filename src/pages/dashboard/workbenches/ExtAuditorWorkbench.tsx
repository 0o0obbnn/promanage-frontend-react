import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ShieldAlert,
  Printer,
  RefreshCw,
  History,
  Lock,
  Loader2,
  Scale
} from 'lucide-react'
import { getAuditorTimeline } from '@/api/modules/dashboard'
import type { AuditorTimeline } from '@/types/dashboard'
import { toast } from 'sonner'
import dayjs from 'dayjs'

export const ExtAuditorWorkbench = () => {
  const { t } = useTranslation()

  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<AuditorTimeline | null>(null)

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await getAuditorTimeline()
      setData(res)
    } catch {
      toast.error(t('views.dashboard.extAuditorWorkbench.fetchFailed'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-once fetch
  }, [])

  const formatDate = (dateStr: string) => {
    return dayjs(dateStr).format('YYYY-MM-DD HH:mm:ss')
  }

  const getRiskColorClass = (score: number) => {
    if (score >= 70) {
      return 'bg-red-500/10 text-red-400 border border-red-500/20'
    }
    if (score >= 40) {
      return 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
    }
    return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
  }

  const getComplianceBadgeClass = (compliance: string) => {
    if (compliance === 'pass') {
      return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
    }
    if (compliance === 'warning') {
      return 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
    }
    return 'bg-red-500/10 text-red-400 border border-red-500/20'
  }

  const getComplianceLabel = (compliance: string) => {
    if (compliance === 'pass') {
      return t('views.dashboard.extAuditorWorkbench.compliant')
    }
    if (compliance === 'warning') {
      return t('views.dashboard.extAuditorWorkbench.warning')
    }
    return t('views.dashboard.extAuditorWorkbench.nonCompliant')
  }

  const handlePrintReport = () => {
    toast.info(t('views.dashboard.extAuditorWorkbench.printToast'))
    setTimeout(() => {
      window.print()
    }, 500)
  }

  return (
    <div className="space-y-6 w-full text-zinc-100" data-role="external-auditor">
      {/* Header Block */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-zinc-800/80 pb-4 gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-mono text-indigo-400 tracking-wider">
            EXTERNAL_AUDITOR_REGULATORY // {t('views.dashboard.extAuditorWorkbench.badge')}
          </span>
          <h1 className="text-2xl font-semibold font-serif tracking-tight text-zinc-100 mt-2">
            {t('views.dashboard.extAuditorWorkbench.title')}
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
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
          <span className="text-xs font-mono text-indigo-500">
            {t('views.dashboard.extAuditorWorkbench.loading')}
          </span>
        </div>
      ) : data ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Sensitive Changes & Diff */}
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 shadow-xl relative">
              <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-indigo-500/30 rounded-tl-lg" />
              <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-indigo-500/30 rounded-br-lg" />

              <div className="border-b border-zinc-800/60 pb-3 mb-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-indigo-400 tracking-wider">
                    SENSITIVE_PERM_LOGS
                  </span>
                  <h2 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {t('views.dashboard.extAuditorWorkbench.sensitivePermHistory')}
                  </h2>
                </div>
                <History className="text-zinc-400" size={18} />
              </div>

              <div className="space-y-4">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {t('views.dashboard.extAuditorWorkbench.sensitivePermDesc')}
                </p>

                <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                  {data.changes.map((change) => (
                    <div
                      key={change.id}
                      className="p-4 bg-zinc-950/40 border border-zinc-850 rounded-xl space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 text-xs">
                          <span className="font-bold text-zinc-200">
                            {t('views.dashboard.extAuditorWorkbench.actor')}: {change.actor}
                          </span>
                          <span className="font-mono text-indigo-400 font-semibold px-1.5 py-0.5 rounded bg-indigo-500/5 border border-indigo-500/10">
                            {change.action}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-mono text-zinc-400">
                          <span>{t('views.dashboard.extAuditorWorkbench.riskScore')}:</span>
                          <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${getRiskColorClass(change.riskScore)}`}>
                            {change.riskScore}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 bg-zinc-950/80 border border-zinc-900 p-3 rounded-lg text-[10px] font-mono leading-relaxed overflow-x-auto">
                        <div className="text-zinc-400">
                          &lt;before&gt; {JSON.stringify(change.before)}
                        </div>
                        <div className="text-zinc-300 border-t border-zinc-900 pt-1.5 mt-1.5">
                          &lt;after&gt; {JSON.stringify(change.after)}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                        <span>{t('views.dashboard.extAuditorWorkbench.timestamp')}: {formatDate(change.timestamp)}</span>
                        <span>{t('views.dashboard.extAuditorWorkbench.relatedProject')}: #{change.projectId}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Flags & Compliance Checklists */}
          <div className="lg:col-span-5 space-y-6">
            {/* High-Risk Flagged Items */}
            <section className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 shadow-xl relative">
              <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-indigo-500/30 rounded-tl-lg" />
              <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-indigo-500/30 rounded-br-lg" />

              <div className="border-b border-zinc-800/60 pb-3 mb-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-indigo-400 tracking-wider">
                    COMPLIANCE_ALERTS
                  </span>
                  <h2 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {t('views.dashboard.extAuditorWorkbench.complianceAlerts')}
                  </h2>
                </div>
                <ShieldAlert className="text-zinc-400" size={18} />
              </div>

              <div className="space-y-3">
                {data.flaggedItems.length === 0 ? (
                  <div className="text-center py-6 text-xs font-mono text-zinc-400">
                    {t('views.dashboard.extAuditorWorkbench.noFlags')}
                  </div>
                ) : (
                  data.flaggedItems.map((flag) => (
                    <div
                      key={flag.id}
                      className="p-3 bg-red-500/5 border border-red-500/10 rounded-xl space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                        <span className="px-1.5 py-0.5 rounded bg-red-500 text-white font-bold tracking-wider">
                          WARNING
                        </span>
                        <span className="text-zinc-400">{formatDate(flag.flaggedAt)}</span>
                      </div>
                      <div className="text-xs font-semibold text-zinc-200">
                        {flag.reason}
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 pt-1 border-t border-zinc-900">
                        <span>{t('views.dashboard.extAuditorWorkbench.followUpStatus')}:</span>
                        <span className={`font-bold ${flag.followUpRequired ? 'text-red-400' : 'text-emerald-400'}`}>
                          {flag.followUpRequired
                            ? t('views.dashboard.extAuditorWorkbench.pendingAction')
                            : t('views.dashboard.extAuditorWorkbench.archived')}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Compliance Policy Matrix */}
            <section className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 shadow-xl relative">
              <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-indigo-500/30 rounded-tl-lg" />
              <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-indigo-500/30 rounded-br-lg" />

              <div className="border-b border-zinc-800/60 pb-3 mb-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-indigo-400 tracking-wider">
                    POLICY_COMPLIANCE_MATRIX
                  </span>
                  <h2 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {t('views.dashboard.extAuditorWorkbench.policyMatrix')}
                  </h2>
                </div>
                <Scale className="text-zinc-400" size={18} />
              </div>

              <div className="space-y-2.5">
                {data.policyMatrix.map((item) => (
                  <div
                    key={item.policy}
                    className="flex items-center justify-between p-3 bg-zinc-950/20 border border-zinc-850/60 rounded-xl text-xs"
                  >
                    <span className="text-zinc-300 font-medium">{item.policy}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getComplianceBadgeClass(item.compliance)}`}>
                      {getComplianceLabel(item.compliance)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Read-Only Action Center */}
            <section className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 shadow-xl relative">
              <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-indigo-500/30 rounded-tl-lg" />
              <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-indigo-500/30 rounded-br-lg" />

              <div className="border-b border-zinc-800/60 pb-3 mb-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-indigo-400 tracking-wider">
                    LOGS_EXPORT_ONLY
                  </span>
                  <h2 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {t('views.dashboard.extAuditorWorkbench.toolbox')}
                  </h2>
                </div>
                <Lock className="text-zinc-400" size={18} />
              </div>

              <div className="space-y-4">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {t('views.dashboard.extAuditorWorkbench.toolboxDesc')}
                </p>

                <button
                  onClick={handlePrintReport}
                  className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-zinc-100 font-medium text-xs transition-all cursor-pointer"
                >
                  <Printer size={14} />
                  <span>
                    {t('views.dashboard.extAuditorWorkbench.printReport')}
                  </span>
                </button>
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="text-zinc-400 font-mono text-xs">
            {t('views.dashboard.extAuditorWorkbench.noData')}
          </div>
        </div>
      )}
    </div>
  )
}
export default ExtAuditorWorkbench
