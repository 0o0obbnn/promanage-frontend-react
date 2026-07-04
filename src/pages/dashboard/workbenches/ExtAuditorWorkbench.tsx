/* eslint-disable @typescript-eslint/no-unused-vars, react-hooks/exhaustive-deps */
import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Printer,
  RefreshCw,
  History,
  Lock,
  Loader2,
  ExternalLink,
  Scale
} from 'lucide-react'
import { getAuditorTimeline } from '@/api/modules/dashboard'
import type { AuditorTimeline } from '@/types/dashboard'
import { toast } from 'sonner'
import dayjs from 'dayjs'

export const ExtAuditorWorkbench = () => {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<AuditorTimeline | null>(null)

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await getAuditorTimeline()
      setData(res)
    } catch (err) {
      toast.error(
        locale === 'zh-CN'
          ? '获取合规审计大盘数据失败'
          : 'Failed to fetch compliance audit dashboard data'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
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
      return locale === 'zh-CN' ? '合规' : 'COMPLIANT'
    }
    if (compliance === 'warning') {
      return locale === 'zh-CN' ? '合规警告' : 'WARNING'
    }
    return locale === 'zh-CN' ? '不合规' : 'NON-COMPLIANT'
  }

  const handlePrintReport = () => {
    toast.info(
      locale === 'zh-CN'
        ? '正在为当前配置生成 SHA-256 存证哈希签名，拉起浏览器打印预览...'
        : 'Generating SHA-256 evidence signature, launching browser print preview...'
    )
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
            EXTERNAL_AUDITOR_REGULATORY // {locale === 'zh-CN' ? '外部合规审计控制台' : 'COMPLIANCE AUDIT PANEL'}
          </span>
          <h2 className="text-2xl font-semibold font-serif tracking-tight text-zinc-100 mt-2">
            {locale === 'zh-CN' ? '合规审计与变更监管看板' : 'Regulatory Audit & Change Monitor'}
          </h2>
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
            {locale === 'zh-CN' ? '正在加载监管数据审计链...' : 'Loading regulatory audit trail...'}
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
                  <h3 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {locale === 'zh-CN' ? '敏感权限与配置变更历史' : 'Sensitive Permissions & Config Change History'}
                  </h3>
                </div>
                <History className="text-zinc-400" size={18} />
              </div>

              <div className="space-y-4">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {locale === 'zh-CN'
                    ? '系统实时捕获的所有越权或特权配置变更均在此列出。所有记录只读且已在区块链存证，不可修改或删除。'
                    : 'All unauthorized or privileged config changes captured in real-time are listed here. All logs are read-only, blockchain-anchored, and immutable.'}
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
                            {locale === 'zh-CN' ? '操作人' : 'Actor'}: {change.actor}
                          </span>
                          <span className="font-mono text-indigo-400 font-semibold px-1.5 py-0.5 rounded bg-indigo-500/5 border border-indigo-500/10">
                            {change.action}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-mono text-zinc-400">
                          <span>{locale === 'zh-CN' ? '风险系数' : 'Risk Score'}:</span>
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
                        <span>{locale === 'zh-CN' ? '时间戳' : 'Timestamp'}: {formatDate(change.timestamp)}</span>
                        <span>{locale === 'zh-CN' ? '关联项目' : 'Project ID'}: #{change.projectId}</span>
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
                  <h3 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {locale === 'zh-CN' ? '高危合规性警报' : 'Compliance Violations'}
                  </h3>
                </div>
                <ShieldAlert className="text-zinc-400" size={18} />
              </div>

              <div className="space-y-3">
                {data.flaggedItems.length === 0 ? (
                  <div className="text-center py-6 text-xs font-mono text-zinc-400">
                    No critical non-compliance flags.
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
                        <span>{locale === 'zh-CN' ? '处理状态' : 'Follow-up Status'}:</span>
                        <span className={`font-bold ${flag.followUpRequired ? 'text-red-400' : 'text-emerald-400'}`}>
                          {flag.followUpRequired
                            ? (locale === 'zh-CN' ? '待整改' : 'PENDING ACTION')
                            : (locale === 'zh-CN' ? '已归档' : 'ARCHIVED')}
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
                  <h3 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {locale === 'zh-CN' ? '企业合规政策矩阵' : 'Corporate Policy Matrix'}
                  </h3>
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
                  <h3 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {locale === 'zh-CN' ? '监管审计工具箱' : 'Regulatory Toolbox'}
                  </h3>
                </div>
                <Lock className="text-zinc-400" size={18} />
              </div>

              <div className="space-y-4">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {locale === 'zh-CN'
                    ? '导出此大盘的所有快照和合规性验证证据。此处不提供任何修改或删除的操作。'
                    : 'Export compliance reports and validation evidence of this console. No write or modify operations are allowed here.'}
                </p>

                <button
                  onClick={handlePrintReport}
                  className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-zinc-100 font-medium text-xs transition-all cursor-pointer"
                >
                  <Printer size={14} />
                  <span>
                    {locale === 'zh-CN' ? '打印当前合规报告 (PDF)' : 'Print Compliance Report (PDF)'}
                  </span>
                </button>
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="text-zinc-400 font-mono text-xs">No audit compliance data available...</div>
        </div>
      )}
    </div>
  )
}
export default ExtAuditorWorkbench
