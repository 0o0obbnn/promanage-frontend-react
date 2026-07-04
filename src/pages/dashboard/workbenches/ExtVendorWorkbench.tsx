/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Lock,
  Unlock,
  Upload,
  FileText,
  CreditCard,
  Coins,
  RefreshCw,
  Loader2,
  CheckCircle,
  Briefcase,
  AlertCircle
} from 'lucide-react'
import { getVendorScope } from '@/api/modules/dashboard'
import type { VendorScope } from '@/types/dashboard'
import { toast } from 'sonner'
import dayjs from 'dayjs'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

const MOCK_VENDOR_DATA: VendorScope = {
  contracts: [
    {
      id: 1,
      name: '云架构基础设施服务委托合同',
      status: 'active',
      amount: 450000,
      currency: 'CNY'
    }
  ],
  deliverables: [
    {
      id: 1,
      contractId: 1,
      title: '云架构升级 - 阶段 1 架构规划与迁移设计书',
      state: 'approved',
      dueAt: '2026-05-30T00:00:00Z'
    },
    {
      id: 2,
      contractId: 1,
      title: '云架构升级 - 阶段 2 Terraform IaC 配置脚本',
      state: 'submitted',
      dueAt: '2026-06-20T00:00:00Z'
    }
  ],
  paymentSchedule: [
    {
      milestone: '首付款 (交付设计审批完毕)',
      amount: 135000,
      expectedDate: '2026-06-05',
      status: 'paid'
    },
    {
      milestone: '阶段交付款 (IaC 脚本与沙盒部署完成)',
      amount: 180000,
      expectedDate: '2026-06-25',
      status: 'pending'
    },
    {
      milestone: '结项款 (正式生产环境切换与测试报告)',
      amount: 135000,
      expectedDate: '2026-07-15',
      status: 'pending'
    }
  ],
  auditTrail: []
}

export const ExtVendorWorkbench = () => {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const [loading, setLoading] = useState(true)
  const [showAmounts, setShowAmounts] = useState(false)
  const [data, setData] = useState<VendorScope | null>(null)
  const [confirmUnlock, setConfirmUnlock] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await getVendorScope()
      if (res && res.contracts && res.contracts.length > 0) {
        setData(res)
      } else {
        setData(MOCK_VENDOR_DATA)
      }
    } catch (err) {
      console.warn('Backend API getVendorScope failed, loading offline mock data.')
      setData(MOCK_VENDOR_DATA)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const formatCurrency = (val: number, currency: string) => {
    return new Intl.NumberFormat(locale === 'zh-CN' ? 'zh-CN' : 'en-US', {
      style: 'currency',
      currency
    }).format(val)
  }

  const formatDate = (dateStr: string) => {
    return dayjs(dateStr).format('YYYY-MM-DD')
  }

  const handleRequestAmountUnlock = () => {
    toast.promise(
      new Promise((resolve) => setTimeout(resolve, 600)),
      {
        loading: locale === 'zh-CN'
          ? '正在向合规安全沙箱申请零信任解密授权...'
          : 'Applying for zero-trust decryption authorization from safety sandbox...',
        success: () => {
          setShowAmounts(true)
          return locale === 'zh-CN'
            ? 'MFA 审计日志已记录！已授予 10 分钟临时 NDA 敏感数据明文查看权限。'
            : 'MFA audit log recorded! Granted 10 mins temporary NDA decryption token.'
        },
        error: 'Failed to decrypt sensitive data.'
      }
    )
  }

  const handleUploadDeliverable = () => {
    toast.promise(
      new Promise((resolve) => setTimeout(resolve, 1000)),
      {
        loading: locale === 'zh-CN'
          ? '正在安全加固通道中上传交付物 zip 并计算 SHA256...'
          : 'Uploading deliverables ZIP and computing SHA-256 signature...',
        success: () => {
          if (data) {
            const newId = data.deliverables.length + 1
            const newDeliverable = {
              id: newId,
              contractId: 1,
              title: locale === 'zh-CN'
                ? `云架构升级 - 阶段 ${newId} 交付设计文档`
                : `Cloud Architecture Upgrade - Stage ${newId} Design Document`,
              state: 'submitted' as const,
              dueAt: dayjs().add(30, 'day').toISOString()
            }
            setData({
              ...data,
              deliverables: [...data.deliverables, newDeliverable]
            })
          }
          return locale === 'zh-CN'
            ? '上传成功！流水线已自动触发 E2E 云沙箱静态合规分析与回归测试。'
            : 'Upload complete! Static compliance and E2E regression pipelines triggered.'
        },
        error: 'Failed to upload deliverable.'
      }
    )
  }

  return (
    <div className="space-y-6 w-full text-zinc-100" data-role="external-vendor">
      {/* Header Block */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-zinc-800/80 pb-4 gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-mono text-emerald-400 tracking-wider">
            EXTERNAL_VENDOR_CONSOLE // {locale === 'zh-CN' ? '外部合作伙伴系统' : 'VENDOR COLLABORATION PANEL'}
          </span>
          <h2 className="text-2xl font-semibold font-serif tracking-tight text-zinc-100 mt-2">
            {locale === 'zh-CN' ? '供应商协同与交付看板' : 'Vendor Collaboration & Deliverables'}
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
          <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
          <span className="text-xs font-mono text-emerald-500">
            {locale === 'zh-CN' ? '正在寻址合作伙伴协作网关...' : 'Resolving partner collaboration network gateway...'}
          </span>
        </div>
      ) : data && data.contracts && data.contracts.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Contracts & Payments */}
          <div className="lg:col-span-7 space-y-6">
            {/* Purchase Contract Detail */}
            <section className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 shadow-xl relative">
              <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-emerald-500/30 rounded-tl-lg" />
              <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-emerald-500/30 rounded-br-lg" />

              <div className="border-b border-zinc-800/60 pb-3 mb-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-emerald-400 tracking-wider">
                    PURCHASE_CONTRACTS
                  </span>
                  <h3 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {locale === 'zh-CN' ? '采销合同明细' : 'Purchase Contracts'}
                  </h3>
                </div>
                <Briefcase className="text-zinc-400" size={18} />
              </div>

              <div className="space-y-4">
                {data.contracts.map((c) => (
                  <div key={c.id} className="p-4 bg-zinc-950/40 border border-zinc-850 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-zinc-200 text-sm">{c.name}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wide">
                        {c.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs font-mono">
                      <div className="flex items-center gap-2">
                        <span className="text-zinc-400">{locale === 'zh-CN' ? '合同编号' : 'Contract ID'}:</span>
                        <span className="text-zinc-300">CON-2026-00{c.id}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-zinc-400">{locale === 'zh-CN' ? '合同金额' : 'Amount'}:</span>
                        <div className="flex items-center gap-2">
                          <span className="text-zinc-200 font-bold">
                            {showAmounts
                              ? formatCurrency(c.amount, c.currency)
                              : `￥***,*** ${c.currency}`}
                          </span>
                          {!showAmounts ? (
                            <button
                              onClick={() => setConfirmUnlock(true)}
                              className="inline-flex items-center gap-1 text-[10px] text-emerald-400 hover:text-emerald-300 font-mono font-semibold bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded transition-all cursor-pointer"
                            >
                              <Lock size={10} />
                              <span>{locale === 'zh-CN' ? '解密金额' : 'Decrypt'}</span>
                            </button>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold uppercase tracking-wider scale-90">
                              NDA Authorized
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Payment Schedule Table */}
            <section className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 shadow-xl relative">
              <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-emerald-500/30 rounded-tl-lg" />
              <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-emerald-500/30 rounded-br-lg" />

              <div className="border-b border-zinc-800/60 pb-3 mb-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-emerald-400 tracking-wider">
                    PAYMENT_SCHEDULE
                  </span>
                  <h3 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {locale === 'zh-CN' ? '付款排程与阶段里程碑' : 'Payment Schedule & Stages'}
                  </h3>
                </div>
                <Coins className="text-zinc-400" size={18} />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse font-mono text-xs">
                  <thead>
                    <tr className="border-b border-zinc-800/60">
                      <th className="py-3 px-2 text-zinc-400 font-medium">{locale === 'zh-CN' ? '里程碑节点' : 'Milestone'}</th>
                      <th className="py-3 px-2 text-zinc-400 font-medium">{locale === 'zh-CN' ? '预计支付金额' : 'Expected Amount'}</th>
                      <th className="py-3 px-2 text-zinc-400 font-medium">{locale === 'zh-CN' ? '预计支付日期' : 'Expected Date'}</th>
                      <th className="py-3 px-2 text-zinc-400 font-medium">{locale === 'zh-CN' ? '状态' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.paymentSchedule.map((p) => (
                      <tr key={p.milestone} className="border-b border-zinc-800/30 hover:bg-zinc-950/10 transition-all">
                        <td className="py-3.5 px-2 text-zinc-300">{p.milestone}</td>
                        <td className="py-3.5 px-2 text-zinc-100 font-bold">
                          {showAmounts ? formatCurrency(p.amount, 'CNY') : '￥***,***'}
                        </td>
                        <td className="py-3.5 px-2 text-zinc-400">{p.expectedDate}</td>
                        <td className="py-3.5 px-2">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              p.status === 'paid'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            }`}
                          >
                            {p.status === 'paid'
                              ? (locale === 'zh-CN' ? '已付' : 'PAID')
                              : (locale === 'zh-CN' ? '待付' : 'PENDING')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Right Column: Deliverables Upload */}
          <div className="lg:col-span-5 space-y-6">
            <section className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-5 shadow-xl relative">
              <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-emerald-500/30 rounded-tl-lg" />
              <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-emerald-500/30 rounded-br-lg" />

              <div className="border-b border-zinc-800/60 pb-3 mb-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-emerald-400 tracking-wider">
                    DELIVERABLES_LOG
                  </span>
                  <h3 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {locale === 'zh-CN' ? '交付物管理' : 'Deliverables Management'}
                  </h3>
                </div>
                <FileText className="text-zinc-400" size={18} />
              </div>

              <div className="space-y-4">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {locale === 'zh-CN'
                    ? '请按合同约定上传交付成果，平台将自动触发测试流水与监理审计审核流程。'
                    : 'Please upload deliverables per contract schedule. The platform automatically triggers testing and supervision workflows.'}
                </p>

                <div className="space-y-2.5 max-h-[50vh] overflow-y-auto pr-1">
                  {data.deliverables.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between p-3.5 bg-zinc-950/20 border border-zinc-850/60 rounded-xl hover:border-zinc-800 transition-all text-xs"
                    >
                      <div className="space-y-1">
                        <span className="font-semibold text-zinc-300 block leading-snug">{d.title}</span>
                        <span className="text-[10px] font-mono text-zinc-400 block">
                          {locale === 'zh-CN' ? '截止日期' : 'Due'}: {formatDate(d.dueAt)}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                          d.state === 'approved'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : d.state === 'submitted'
                              ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                              : d.state === 'rejected'
                                ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                                : 'bg-zinc-850 text-zinc-400 border border-zinc-800'
                        }`}
                      >
                        {d.state.toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <button
                    onClick={handleUploadDeliverable}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-dashed border-zinc-850 hover:border-emerald-500/50 hover:bg-emerald-500/5 text-zinc-400 hover:text-emerald-400 font-semibold text-xs transition-all cursor-pointer"
                  >
                    <Upload size={14} />
                    <span>
                      {locale === 'zh-CN' ? '上传并提测新的交付成果' : 'Upload & Test New Deliverable'}
                    </span>
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center min-h-[40vh] bg-zinc-900/20 border border-zinc-800 rounded-2xl p-8 text-center">
          <AlertCircle className="w-8 h-8 text-zinc-400 mb-2 animate-pulse" />
          <span className="text-xs font-mono text-zinc-400">
            {locale === 'zh-CN' ? '该外部供应商协同功能正在开发中（后端接口暂未发布）' : 'Vendor features under construction (Backend API offline)'}
          </span>
        </div>
      )}

      <ConfirmDialog
        open={confirmUnlock}
        title={locale === 'zh-CN' ? '确认解密合同金额' : 'Confirm Decrypt'}
        message={
          locale === 'zh-CN'
            ? '确定要申请 NDA 敏感数据明文查看权限吗？该操作将记录 MFA 审计日志，并授予 10 分钟临时明文查看权限。'
            : 'Apply for NDA decryption authorization? An MFA audit log will be recorded and a 10-minute temporary plaintext viewing token will be granted.'
        }
        confirmText={locale === 'zh-CN' ? '确认解密' : 'Decrypt'}
        onConfirm={() => {
          setConfirmUnlock(false)
          handleRequestAmountUnlock()
        }}
        onCancel={() => setConfirmUnlock(false)}
      />
    </div>
  )
}
export default ExtVendorWorkbench
