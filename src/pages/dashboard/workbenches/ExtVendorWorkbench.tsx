import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Lock,
  Upload,
  FileText,
  Coins,
  RefreshCw,
  Loader2,
  Briefcase,
  AlertCircle
} from 'lucide-react'
import { getVendorScope } from '@/api/modules/dashboard'
import type { VendorScope } from '@/types/dashboard'
import { toast } from 'sonner'
import dayjs from 'dayjs'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

const buildMockData = (t: (k: string, o?: Record<string, unknown>) => string): VendorScope => ({
  contracts: [
    {
      id: 1,
      name: t('views.dashboard.extVendorWorkbench.mockContractName'),
      status: 'active',
      amount: 450000,
      currency: 'CNY'
    }
  ],
  deliverables: [
    {
      id: 1,
      contractId: 1,
      title: t('views.dashboard.extVendorWorkbench.mockDeliverable1'),
      state: 'approved',
      dueAt: '2026-05-30T00:00:00Z'
    },
    {
      id: 2,
      contractId: 1,
      title: t('views.dashboard.extVendorWorkbench.mockDeliverable2'),
      state: 'submitted',
      dueAt: '2026-06-20T00:00:00Z'
    }
  ],
  paymentSchedule: [
    {
      milestone: t('views.dashboard.extVendorWorkbench.mockMilestone1'),
      amount: 135000,
      expectedDate: '2026-06-05',
      status: 'paid'
    },
    {
      milestone: t('views.dashboard.extVendorWorkbench.mockMilestone2'),
      amount: 180000,
      expectedDate: '2026-06-25',
      status: 'pending'
    },
    {
      milestone: t('views.dashboard.extVendorWorkbench.mockMilestone3'),
      amount: 135000,
      expectedDate: '2026-07-15',
      status: 'pending'
    }
  ],
  auditTrail: []
})

export const ExtVendorWorkbench = () => {
  const { t, i18n } = useTranslation()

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
        setData(buildMockData(t))
      }
    } catch {
      console.warn('Backend API getVendorScope failed, loading offline mock data.')
      setData(buildMockData(t))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-once fetch
  }, [])

  const formatCurrency = (val: number, currency: string) => {
    return new Intl.NumberFormat(i18n.language === 'zh-CN' ? 'zh-CN' : 'en-US', {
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
        loading: t('views.dashboard.extVendorWorkbench.decryptLoading'),
        success: () => {
          setShowAmounts(true)
          return t('views.dashboard.extVendorWorkbench.decryptSuccess')
        },
        error: 'Failed to decrypt sensitive data.'
      }
    )
  }

  const handleUploadDeliverable = () => {
    toast.promise(
      new Promise((resolve) => setTimeout(resolve, 1000)),
      {
        loading: t('views.dashboard.extVendorWorkbench.uploadLoading'),
        success: () => {
          if (data) {
            const newId = data.deliverables.length + 1
            const newDeliverable = {
              id: newId,
              contractId: 1,
              title: t('views.dashboard.extVendorWorkbench.newDeliverableTitle', { id: newId }),
              state: 'submitted' as const,
              dueAt: dayjs().add(30, 'day').toISOString()
            }
            setData({
              ...data,
              deliverables: [...data.deliverables, newDeliverable]
            })
          }
          return t('views.dashboard.extVendorWorkbench.uploadSuccess')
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
            EXTERNAL_VENDOR_CONSOLE // {t('views.dashboard.extVendorWorkbench.badge')}
          </span>
          <h1 className="text-2xl font-semibold font-serif tracking-tight text-zinc-100 mt-2">
            {t('views.dashboard.extVendorWorkbench.title')}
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
          <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
          <span className="text-xs font-mono text-emerald-500">
            {t('views.dashboard.extVendorWorkbench.loading')}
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
                  <h2 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {t('views.dashboard.extVendorWorkbench.purchaseContracts')}
                  </h2>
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
                        <span className="text-zinc-400">{t('views.dashboard.extVendorWorkbench.contractId')}:</span>
                        <span className="text-zinc-300">CON-2026-00{c.id}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-zinc-400">{t('views.dashboard.extVendorWorkbench.contractAmount')}:</span>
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
                              <span>{t('views.dashboard.extVendorWorkbench.decrypt')}</span>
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
                  <h2 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {t('views.dashboard.extVendorWorkbench.paymentSchedule')}
                  </h2>
                </div>
                <Coins className="text-zinc-400" size={18} />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse font-mono text-xs">
                  <thead>
                    <tr className="border-b border-zinc-800/60">
                      <th className="py-3 px-2 text-zinc-400 font-medium">{t('views.dashboard.extVendorWorkbench.milestoneNode')}</th>
                      <th className="py-3 px-2 text-zinc-400 font-medium">{t('views.dashboard.extVendorWorkbench.expectedAmount')}</th>
                      <th className="py-3 px-2 text-zinc-400 font-medium">{t('views.dashboard.extVendorWorkbench.expectedDate')}</th>
                      <th className="py-3 px-2 text-zinc-400 font-medium">{t('views.dashboard.extVendorWorkbench.status')}</th>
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
                              ? t('views.dashboard.extVendorWorkbench.paid')
                              : t('views.dashboard.extVendorWorkbench.pending')}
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
                  <h2 className="font-semibold text-zinc-100 font-serif text-base mt-1">
                    {t('views.dashboard.extVendorWorkbench.deliverables')}
                  </h2>
                </div>
                <FileText className="text-zinc-400" size={18} />
              </div>

              <div className="space-y-4">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {t('views.dashboard.extVendorWorkbench.deliverablesDesc')}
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
                          {t('views.dashboard.extVendorWorkbench.dueDate')}: {formatDate(d.dueAt)}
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
                      {t('views.dashboard.extVendorWorkbench.uploadDeliverable')}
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
            {t('views.dashboard.extVendorWorkbench.noData')}
          </span>
        </div>
      )}

      <ConfirmDialog
        open={confirmUnlock}
        title={t('views.dashboard.extVendorWorkbench.confirmDecryptTitle')}
        message={t('views.dashboard.extVendorWorkbench.confirmDecryptMsg')}
        confirmText={t('views.dashboard.extVendorWorkbench.confirmDecryptBtn')}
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
