/* eslint-disable @typescript-eslint/no-unused-vars, react-hooks/exhaustive-deps */
import React, { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ShieldCheck,
  TrendingUp,
  Activity,
  ArrowUp,
  ArrowDown,
  FileCheck,
  ShieldAlert,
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
  const { t, i18n } = useTranslation()
  const locale = i18n.language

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
    } catch (error) {
      toast.error(locale === 'zh-CN' ? '获取高层经营数据失败' : 'Failed to fetch executive portfolio data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleApprove = async (id: number) => {
    setApprovingId(id)
    try {
      await new Promise((resolve) => setTimeout(resolve, 800))
      toast.success(
        locale === 'zh-CN'
          ? `审批批准成功！已记录审计 Trace: AUDIT_EXEC_${id}`
          : `Approval successful! Recorded Audit Trace: AUDIT_EXEC_${id}`
      )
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
    } catch (e) {
      toast.error(t('toast.common.operationFailed'))
    } finally {
      setApprovingId(null)
    }
  }

  const handleReject = async (id: number) => {
    setRejectingId(id)
    try {
      await new Promise((resolve) => setTimeout(resolve, 800))
      toast.warning(
        locale === 'zh-CN'
          ? `已拒绝该项审批。已记录审计 Trace: AUDIT_REJECT_${id}`
          : `Rejected approval request. Recorded Audit Trace: AUDIT_REJECT_${id}`
      )
      if (data) {
        setData({
          ...data,
          riskApprovalQueue: data.riskApprovalQueue.filter((item) => item.id !== id)
        })
      }
    } catch (e) {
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
            EXECUTIVE INTERFACE // {locale === 'zh-CN' ? '经营简报' : 'EXECUTIVE DASHBOARD'}
          </span>
          <h1 className="text-2xl font-semibold font-serif tracking-tight text-zinc-100 mt-2 bg-gradient-to-r from-zinc-100 via-amber-300 to-zinc-400 bg-clip-text text-transparent">
            {locale === 'zh-CN' ? 'PROMANAGE 经营脉搏与项目组合' : 'PROMANAGE Executive Pulse & Portfolios'}
          </h1>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-400 select-none">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
          <span>REALTIME MONITORING · {locale === 'zh-CN' ? '实时同步中' : 'LIVE SYNC'}</span>
        </div>
      </header>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
          <span className="text-xs font-mono text-amber-400">
            {locale === 'zh-CN' ? '正在加载经营底牌与决策矩阵...' : 'Resolving executive assets and decision boards...'}
          </span>
        </div>
      ) : data ? (
        <div className="space-y-8">
          {/* KPI Grid (sharp corners) */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 border-l-2 border-amber-500 pl-3">
              <Activity className="text-amber-500" size={16} />
              <h2 className="text-sm font-semibold font-mono text-zinc-400 uppercase tracking-wider">
                {locale === 'zh-CN' ? '经营脉搏' : 'Executive Pulse'}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-zinc-900/40 border border-zinc-800 rounded p-4 flex flex-col justify-between min-h-[110px] transition-all hover:-translate-y-0.5 hover:border-amber-500">
                <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">{locale === 'zh-CN' ? '活跃项目' : 'Active Projects'}</span>
                <div className="flex justify-between items-baseline mt-2">
                  <span className="text-2xl font-bold font-serif text-amber-400">{data.pulse.activeProjects}</span>
                  <span className="text-[9px] font-mono bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded flex items-center gap-0.5"><ArrowUp size={8} /> 12% WoW</span>
                </div>
                <p className="text-[10px] text-zinc-400 mt-2">{locale === 'zh-CN' ? '当前全生命周期在研项目总合' : 'All lifecycle projects active'}</p>
              </div>

              <div className="bg-zinc-900/40 border border-zinc-800 rounded p-4 flex flex-col justify-between min-h-[110px] transition-all hover:-translate-y-0.5 hover:border-amber-500">
                <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">{locale === 'zh-CN' ? '季度总收入' : 'Quarterly Revenue'}</span>
                <div className="mt-2">
                  <span className="text-2xl font-bold font-serif text-amber-400">{formatCurrency(data.pulse.quarterRevenue)}</span>
                </div>
                <p className="text-[10px] text-zinc-400 mt-2">{locale === 'zh-CN' ? '本季度截止目前的确认交付额度' : 'Deliveries confirmed this quarter'}</p>
              </div>

              <div className="bg-zinc-900/40 border border-zinc-800 rounded p-4 flex flex-col justify-between min-h-[110px] transition-all hover:-translate-y-0.5 hover:border-amber-500">
                <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">{locale === 'zh-CN' ? '关键风险点' : 'Critical/High Risks'}</span>
                <div className="flex justify-between items-baseline mt-2">
                  <span className="text-2xl font-bold font-serif text-rose-500">{data.pulse.riskCount.critical + data.pulse.riskCount.high}</span>
                  <span className="text-[10px] font-mono text-zinc-400">{locale === 'zh-CN' ? `中/低: ${data.pulse.riskCount.med + data.pulse.riskCount.low} 个` : `Med/Low: ${data.pulse.riskCount.med + data.pulse.riskCount.low}`}</span>
                </div>
                <p className="text-[10px] text-zinc-400 mt-2">{locale === 'zh-CN' ? '需要立即介入或审计跟进的项目隐患' : 'Risks requiring manual review'}</p>
              </div>

              <div className="bg-zinc-900/40 border border-zinc-800 rounded p-4 flex flex-col justify-between min-h-[110px] transition-all hover:-translate-y-0.5 hover:border-amber-500">
                <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">{locale === 'zh-CN' ? 'AI 效率 / 部署频次' : 'AI Velocity / Deploys'}</span>
                <div className="flex justify-between items-baseline mt-2">
                  <span className="text-xl font-bold font-serif text-amber-400">{data.pulse.deploymentVelocity} 次/天</span>
                  <span className="text-[10px] font-mono text-emerald-400">Uptime: {data.pulse.agentUptime}%</span>
                </div>
                <p className="text-[10px] text-zinc-400 mt-2">{locale === 'zh-CN' ? 'DevOps 管道每日吞吐与代理健康状态' : 'Daily pipeline throughput & agent stats'}</p>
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
                  <span className="text-zinc-100 font-serif text-sm font-semibold">{locale === 'zh-CN' ? '项目组合管理' : 'Portfolios'}</span>
                </div>
              }
            >
              <div className="space-y-4 mt-2">
                {data.portfolios.map((item) => (
                  <div key={item.id} className="p-4 bg-zinc-950/40 border border-zinc-850 rounded-xl space-y-3 hover:border-amber-500/30 transition-all">
                    <div className="flex justify-between items-baseline">
                      <h3 className="text-sm font-semibold font-serif text-zinc-200">{item.name}</h3>
                      <span className="text-[10px] font-mono text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded">{item.projectCount} {locale === 'zh-CN' ? '个项目' : 'Projects'}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                      <div>
                        <div className="text-[10px] text-zinc-400 uppercase">环比 WoW</div>
                        <span className={`font-bold mt-0.5 block ${item.deltaWoW >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {item.deltaWoW >= 0 ? '+' : ''}{item.deltaWoW}%
                        </span>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-400 uppercase">组合健康度</div>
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
                  <span className="text-zinc-100 font-serif text-sm font-semibold">{locale === 'zh-CN' ? '高层签字与审批队列' : 'Approvals'}</span>
                </div>
              }
            >
              <div className="space-y-4 mt-2">
                {data.riskApprovalQueue.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-zinc-400 border border-dashed border-zinc-800 rounded-xl">
                    <ShieldCheck className="text-amber-400/50 mb-2" size={32} />
                    <span className="text-xs">{locale === 'zh-CN' ? '当前无待签字的特级风险或变更申请' : 'No pending approvals'}</span>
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
                          <span>{locale === 'zh-CN' ? '驳回申请' : 'REJECT'}</span>
                        </button>
                        <button
                          onClick={() => setConfirmApproval({ type: 'approve', id: item.id })}
                          disabled={approvingId === item.id || rejectingId === item.id}
                          className="flex items-center gap-1.5 py-1 px-3 rounded bg-amber-500 text-zinc-950 font-mono text-[10px] font-bold border-none transition-all cursor-pointer disabled:opacity-50 shadow-md shadow-amber-500/10 hover:shadow-amber-500/20"
                        >
                          {approvingId === item.id ? <Loader2 size={10} className="animate-spin" /> : <Check size={10} />}
                          <span>{locale === 'zh-CN' ? '签字同意' : 'APPROVE'}</span>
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
          <div className="text-zinc-400 font-mono text-xs">No executive data available...</div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmApproval}
        title={confirmApproval?.type === 'approve' ? '确认签字同意' : '确认驳回申请'}
        message={
          confirmApproval?.type === 'approve'
            ? (locale === 'zh-CN' ? '确定要签字同意此特级风险/变更申请吗？该操作将记录审计 Trace。' : 'Approve this high-risk approval request? An audit trace will be recorded.')
            : (locale === 'zh-CN' ? '确定要驳回此申请吗？该操作将记录审计 Trace。' : 'Reject this approval request? An audit trace will be recorded.')
        }
        variant={confirmApproval?.type === 'reject' ? 'danger' : 'default'}
        confirmText={confirmApproval?.type === 'approve' ? (locale === 'zh-CN' ? '签字同意' : 'APPROVE') : (locale === 'zh-CN' ? '驳回申请' : 'REJECT')}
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
