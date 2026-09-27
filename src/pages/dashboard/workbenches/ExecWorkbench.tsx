import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ShieldCheck,
  Activity,
  ArrowUp,
  FileCheck,
  Loader2,
  FolderDot,
  Check,
  X
} from 'lucide-react'
import { getExecPortfolio } from '@/api/modules/dashboard'
import type { ExecPortfolio } from '@/types/dashboard'
import { BentoCell } from '../components/BentoCell'
import { CyberProgress } from '../components/CyberProgress'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

export const ExecWorkbench = () => {
  const { t } = useTranslation()

  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<ExecPortfolio | null>(null)
  const [approvingId, setApprovingId] = useState<number | null>(null)
  const [rejectingId, setRejectingId] = useState<number | null>(null)
  const [confirmApproval, setConfirmApproval] = useState<{ type: 'approve' | 'reject'; id: number } | null>(null)

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      maximumFractionDigits: 0
    }).format(value)
  }

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await getExecPortfolio()
      setData(res)
    } catch {
      toast.error(t('views.dashboard.execWorkbench.fetchFailed'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-once fetch
  }, [])

  const handleApprove = async (id: number) => {
    setApprovingId(id)
    try {
      await new Promise((resolve) => setTimeout(resolve, 800))
      toast.success(t('views.dashboard.execWorkbench.approveSuccess', { id }))
      if (data) {
        setData({
          ...data,
          riskApprovalQueue: data.riskApprovalQueue.filter((item) => item.id !== id),
          pulse: {
            ...data.pulse,
            activeProjects: data.pulse.activeProjects + 1
          }
        })
      }
    } catch {
      toast.error(t('toast.common.operationFailed'))
    } finally {
      setApprovingId(null)
    }
  }

  const handleReject = async (id: number) => {
    setRejectingId(id)
    try {
      await new Promise((resolve) => setTimeout(resolve, 800))
      toast.warning(t('views.dashboard.execWorkbench.rejectSuccess', { id }))
      if (data) {
        setData({
          ...data,
          riskApprovalQueue: data.riskApprovalQueue.filter((item) => item.id !== id)
        })
      }
    } catch {
      toast.error(t('toast.common.operationFailed'))
    } finally {
      setRejectingId(null)
    }
  }

  return (
    <div className="space-y-6 w-full text-zinc-100" data-role="executive">
      {/* Header Block */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-zinc-800 pb-4 gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-[10px] font-mono text-amber-500 tracking-wider">
            EXECUTIVE INTERFACE // {t('views.dashboard.execWorkbench.badge')}
          </span>
          <h1 className="text-2xl font-semibold font-serif tracking-tight text-zinc-100 mt-2 bg-gradient-to-r from-zinc-100 via-amber-300 to-zinc-400 bg-clip-text text-transparent">
            {t('views.dashboard.execWorkbench.title')}
          </h1>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-400 select-none">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
          <span>REALTIME MONITORING · {t('views.dashboard.execWorkbench.liveSync')}</span>
        </div>
      </header>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
          <span className="text-xs font-mono text-amber-400">
            {t('views.dashboard.execWorkbench.loading')}
          </span>
        </div>
      ) : data ? (
        <div className="space-y-8">
          {/* KPI Grid (sharp corners) */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 border-l-2 border-amber-500 pl-3">
              <Activity className="text-amber-500" size={16} />
              <h2 className="text-sm font-semibold font-mono text-zinc-400 uppercase tracking-wider">
                {t('views.dashboard.execWorkbench.executivePulse')}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-zinc-900/40 border border-zinc-800 rounded p-4 flex flex-col justify-between min-h-[110px] transition-all hover:-translate-y-0.5 hover:border-amber-500">
                <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">{t('views.dashboard.execWorkbench.activeProjects')}</span>
                <div className="flex justify-between items-baseline mt-2">
                  <span className="text-2xl font-bold font-serif text-amber-400">{data.pulse.activeProjects}</span>
                  <span className="text-[9px] font-mono bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded flex items-center gap-0.5"><ArrowUp size={8} /> 12% WoW</span>
                </div>
                <p className="text-[10px] text-zinc-400 mt-2">{t('views.dashboard.execWorkbench.activeProjectsDesc')}</p>
              </div>

              <div className="bg-zinc-900/40 border border-zinc-800 rounded p-4 flex flex-col justify-between min-h-[110px] transition-all hover:-translate-y-0.5 hover:border-amber-500">
                <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">{t('views.dashboard.execWorkbench.quarterlyRevenue')}</span>
                <div className="mt-2">
                  <span className="text-2xl font-bold font-serif text-amber-400">{formatCurrency(data.pulse.quarterRevenue)}</span>
                </div>
                <p className="text-[10px] text-zinc-400 mt-2">{t('views.dashboard.execWorkbench.quarterlyRevenueDesc')}</p>
              </div>

              <div className="bg-zinc-900/40 border border-zinc-800 rounded p-4 flex flex-col justify-between min-h-[110px] transition-all hover:-translate-y-0.5 hover:border-amber-500">
                <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">{t('views.dashboard.execWorkbench.criticalRisks')}</span>
                <div className="flex justify-between items-baseline mt-2">
                  <span className="text-2xl font-bold font-serif text-rose-500">{data.pulse.riskCount.critical + data.pulse.riskCount.high}</span>
                  <span className="text-[10px] font-mono text-zinc-400">{t('views.dashboard.execWorkbench.riskMedLow', { count: data.pulse.riskCount.med + data.pulse.riskCount.low })}</span>
                </div>
                <p className="text-[10px] text-zinc-400 mt-2">{t('views.dashboard.execWorkbench.criticalRisksDesc')}</p>
              </div>

              <div className="bg-zinc-900/40 border border-zinc-800 rounded p-4 flex flex-col justify-between min-h-[110px] transition-all hover:-translate-y-0.5 hover:border-amber-500">
                <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">{t('views.dashboard.execWorkbench.aiVelocity')}</span>
                <div className="flex justify-between items-baseline mt-2">
                  <span className="text-xl font-bold font-serif text-amber-400">{t('views.dashboard.execWorkbench.deploymentsPerDay', { count: data.pulse.deploymentVelocity })}</span>
                  <span className="text-[10px] font-mono text-emerald-400">Uptime: {data.pulse.agentUptime}%</span>
                </div>
                <p className="text-[10px] text-zinc-400 mt-2">{t('views.dashboard.execWorkbench.aiVelocityDesc')}</p>
              </div>
            </div>
          </section>

          {/* Symmetrical columns: Portfolios & Approvals */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Portfolios list */}
            <BentoCell
              title={
                <div className="flex items-center gap-2">
                  <FolderDot className="text-amber-500" size={16} />
                  <span className="text-zinc-100 font-serif text-sm font-semibold">{t('views.dashboard.execWorkbench.portfolios')}</span>
                </div>
              }
            >
              <div className="space-y-4 mt-2">
                {data.portfolios.map((item) => (
                  <div key={item.id} className="p-4 bg-zinc-950/40 border border-zinc-850 rounded-xl space-y-3 hover:border-amber-500/30 transition-all">
                    <div className="flex justify-between items-baseline">
                      <h3 className="text-sm font-semibold font-serif text-zinc-200">{item.name}</h3>
                      <span className="text-[10px] font-mono text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded">{t('views.dashboard.execWorkbench.projectsCount', { count: item.projectCount })}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                      <div>
                        <div className="text-[10px] text-zinc-400 uppercase">{t('views.dashboard.execWorkbench.wowDelta')}</div>
                        <span className={`font-bold mt-0.5 block ${item.deltaWoW >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {item.deltaWoW >= 0 ? '+' : ''}{item.deltaWoW}%
                        </span>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-400 uppercase">{t('views.dashboard.execWorkbench.portfolioHealth')}</div>
                        <span className="font-bold text-amber-400 mt-0.5 block">{item.healthScore}</span>
                      </div>
                    </div>
                    <div className="pt-1">
                      <CyberProgress value={item.healthScore} color="amber" />
                    </div>
                  </div>
                ))}
              </div>
            </BentoCell>

            {/* Approvals Board */}
            <BentoCell
              title={
                <div className="flex items-center gap-2">
                  <FileCheck className="text-amber-500" size={16} />
                  <span className="text-zinc-100 font-serif text-sm font-semibold">{t('views.dashboard.execWorkbench.approvals')}</span>
                </div>
              }
            >
              <div className="space-y-4 mt-2">
                {data.riskApprovalQueue.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-zinc-400 border border-dashed border-zinc-800 rounded-xl">
                    <ShieldCheck className="text-amber-400/50 mb-2" size={32} />
                    <span className="text-xs">{t('views.dashboard.execWorkbench.noPending')}</span>
                  </div>
                ) : (
                  data.riskApprovalQueue.map((item) => (
                    <div key={item.id} className="p-4 bg-zinc-950/40 border border-zinc-850 rounded-xl space-y-3">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded font-mono uppercase ${
                            item.severity === 'critical' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}>
                            {item.severity}
                          </span>
                          <span className="text-xs font-semibold text-zinc-300">{item.projectName}</span>
                        </div>
                        <span className="text-[9px] font-mono text-zinc-400">
                          {item.submittedAt.slice(11, 16)} / {item.submittedBy}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed font-mono">{item.summary}</p>
                      <div className="flex gap-2 justify-end pt-1">
                        <button
                          onClick={() => setConfirmApproval({ type: 'reject', id: item.id })}
                          disabled={rejectingId === item.id || approvingId === item.id}
                          className="flex items-center gap-1.5 py-1 px-2.5 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-mono text-[10px] font-semibold border border-rose-500/20 transition-all cursor-pointer bg-transparent disabled:opacity-50"
                        >
                          {rejectingId === item.id ? <Loader2 size={10} className="animate-spin" /> : <X size={10} />}
                          <span>{t('views.dashboard.execWorkbench.reject')}</span>
                        </button>
                        <button
                          onClick={() => setConfirmApproval({ type: 'approve', id: item.id })}
                          disabled={approvingId === item.id || rejectingId === item.id}
                          className="flex items-center gap-1.5 py-1 px-3 rounded bg-amber-500 text-zinc-950 font-mono text-[10px] font-bold border-none transition-all cursor-pointer disabled:opacity-50 shadow-md shadow-amber-500/10 hover:shadow-amber-500/20"
                        >
                          {approvingId === item.id ? <Loader2 size={10} className="animate-spin" /> : <Check size={10} />}
                          <span>{t('views.dashboard.execWorkbench.approve')}</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </BentoCell>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="text-zinc-400 font-mono text-xs">{t('views.dashboard.execWorkbench.noData')}</div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmApproval}
        title={confirmApproval?.type === 'approve' ? t('views.dashboard.execWorkbench.confirmApprove') : t('views.dashboard.execWorkbench.confirmReject')}
        message={
          confirmApproval?.type === 'approve'
            ? t('views.dashboard.execWorkbench.confirmApproveMsg')
            : t('views.dashboard.execWorkbench.confirmRejectMsg')
        }
        variant={confirmApproval?.type === 'reject' ? 'danger' : 'default'}
        confirmText={confirmApproval?.type === 'approve' ? t('views.dashboard.execWorkbench.approveBtn') : t('views.dashboard.execWorkbench.rejectBtn')}
        onConfirm={() => {
          if (confirmApproval?.type === 'approve') handleApprove(confirmApproval.id)
          else if (confirmApproval?.type === 'reject') handleReject(confirmApproval.id)
          setConfirmApproval(null)
        }}
        onCancel={() => setConfirmApproval(null)}
      />
    </div>
  )
}
export default ExecWorkbench
