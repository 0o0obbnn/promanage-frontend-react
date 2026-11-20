/**
 * 设置页 — 订阅计划面板（M4 计费最小可用）。
 * 当前订阅状态（计划/License/用量）+ 套餐目录卡片 + 开通/升级/降级（组织管理员）。
 * 无支付网关：开通即生效，配额依据 License.planType。
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { Check, CreditCard } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuthStore } from '@/stores/useAuthStore'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { billingApi, type BillingPlan, type OrganizationSubscription } from '@/api/modules/billing'
import { workspaceApi } from '@/api/modules/workspace'
import { useQuery as useWorkspaceQuery } from '@tanstack/react-query'

const PLAN_LABEL_KEY: Record<string, string> = {
  FREE: 'views.billing.planFree',
  BASIC: 'views.billing.planBasic',
  PROFESSIONAL: 'views.billing.planProfessional',
  ENTERPRISE: 'views.billing.planEnterprise',
}

function formatPrice(plan: BillingPlan, t: (k: string) => string): string {
  if (plan.priceCnyPerMonth === 0) return t('views.billing.free')
  if (plan.priceCnyPerMonth === -1) return t('views.billing.contactSales')
  return `¥${plan.priceCnyPerMonth}/${t('views.billing.perMonth')}`
}

export function SubscriptionPanel() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const activeWorkspace = useWorkspaceStore((s) => s.activeWorkspace)
  // settings 页无 workspace 上下文：activeWorkspace 优先，否则取组织列表首个
  const { data: workspaceList } = useWorkspaceQuery({
    queryKey: ['workspaces'],
    queryFn: () => workspaceApi.list(),
  })
  const orgId = activeWorkspace?.id ?? workspaceList?.[0]?.id
  const canManage = hasPermission('org:update')

  const [months, setMonths] = useState(12)

  const { data: plans = [] } = useQuery({
    queryKey: ['billing', 'plans'],
    queryFn: () => billingApi.listPlans(),
  })
  const { data: subscription } = useQuery({
    queryKey: ['billing', 'subscription', orgId],
    queryFn: () => billingApi.getSubscription(orgId),
    enabled: orgId != null,
  })

  const subscribeMutation = useMutation({
    mutationFn: (plan: string) => billingApi.subscribe(orgId, plan, months),
    onSuccess: (res: OrganizationSubscription) => {
      toast.success(t('views.billing.subscribedToast', { plan: res.plan }))
      void qc.invalidateQueries({ queryKey: ['billing'] })
    },
    onError: (err: unknown) =>
      toast.error(t('views.billing.actionFailed', { error: err instanceof Error ? err.message : String(err) })),
  })

  if (orgId == null) return null

  const usageRows: Array<{ label: string; used?: number; max?: number }> = [
    { label: t('views.billing.usageProjects'), used: subscription?.usedProjects },
    { label: t('views.billing.usageDocuments'), used: subscription?.usedDocuments },
    { label: t('views.billing.usageTasks'), used: subscription?.usedTasks },
  ]

  return (
    <section className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-5 space-y-4">
      <h2 className="text-sm font-medium text-zinc-200 flex items-center gap-1.5">
        <CreditCard size={14} className="text-indigo-400" />
        {t('views.billing.title')}
      </h2>

      {/* 当前订阅 */}
      {subscription && (
        <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-3 space-y-1.5">
          <div className="text-xs text-zinc-200">
            {t('views.billing.currentPlan')}
            <span className="ml-2 font-medium text-indigo-300">
              {t(PLAN_LABEL_KEY[subscription.plan] ?? 'views.billing.planFree')}
            </span>
            {subscription.licenseStatus && (
              <span className="ml-2 text-[10px] text-zinc-400">{subscription.licenseStatus}</span>
            )}
          </div>
          {subscription.expiresAt && (
            <div className="text-[10px] text-zinc-400">
              {t('views.billing.expiresAt')}: {subscription.expiresAt.slice(0, 10)}
            </div>
          )}
          <div className="flex flex-wrap gap-x-4 gap-y-0.5 pt-1">
            {usageRows.map((row) => (
              <span key={row.label} className="text-[10px] text-zinc-400">
                {row.label}: {row.used ?? 0}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 套餐目录 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {plans.map((plan: BillingPlan) => {
          const isCurrent = subscription?.plan === plan.code
          return (
            <div
              key={plan.code}
              className={`rounded-lg border p-3 space-y-2 ${
                isCurrent ? 'border-indigo-500 bg-indigo-500/10' : 'border-zinc-800 bg-zinc-950/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-200">{t(PLAN_LABEL_KEY[plan.code] ?? plan.code)}</span>
                <span className="text-xs text-zinc-400">{formatPrice(plan, t)}</span>
              </div>
              <ul className="space-y-0.5">
                {plan.features.map((f) => (
                  <li key={f} className="text-[10px] text-zinc-400 flex items-center gap-1">
                    <Check size={10} className="text-emerald-400 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              {canManage && !isCurrent && (
                <div className="flex items-center gap-2 pt-1">
                  {plan.priceCnyPerMonth > 0 && (
                    <Input
                      type="number"
                      min={1}
                      max={36}
                      value={months}
                      onChange={(e) => setMonths(Number(e.target.value))}
                      className="bg-zinc-950 border-zinc-800 text-xs h-7 w-16"
                      aria-label={t('views.billing.months')}
                    />
                  )}
                  <Button
                    onClick={() => subscribeMutation.mutate(plan.code)}
                    disabled={subscribeMutation.isPending || (isCurrent && plan.code === 'FREE')}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-7 px-2"
                  >
                    {isCurrent
                      ? t('views.billing.currentBadge')
                      : plan.priceCnyPerMonth === 0
                        ? t('views.billing.downgrade')
                        : t('views.billing.upgrade')}
                  </Button>
                </div>
              )}
            </div>
          )
        })}
      </div>
      <p className="text-[10px] text-zinc-400">{t('views.billing.noGatewayNotice')}</p>
    </section>
  )
}
