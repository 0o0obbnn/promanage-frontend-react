/**
 * 策略管理（M3-05e 增强版）。
 * 接真实 /api/v1/admin/policies，按 policy: 权限码渲染写操作（启用/禁用 + 详情配置）。
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { systemApi } from '@/api/modules/system'
import type { PolicyItem } from '@/api/modules/system'
import { Can } from '@/components/common/Can'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

const RISK_CLS: Record<string, string> = {
  LOW: 'bg-zinc-800 text-zinc-400',
  MEDIUM: 'bg-amber-500/10 text-amber-400',
  HIGH: 'bg-orange-500/10 text-orange-400',
  CRITICAL: 'bg-rose-500/10 text-rose-400',
}
const RISK_KEY: Record<string, string> = {
  LOW: 'riskLow',
  MEDIUM: 'riskMedium',
  HIGH: 'riskHigh',
  CRITICAL: 'riskCritical',
}

// 策略配置编辑表单
function PolicyConfigForm({ policy, onClose }: { policy: PolicyItem; onClose: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [config, setConfig] = useState<Record<string, string | number | boolean>>({})

  // 根据策略类型初始化配置
  useState(() => {
    const initialConfig: Record<string, string | number | boolean> = {}
    if (policy.config) {
      Object.entries(policy.config || {}).forEach(([key, value]) => {
        initialConfig[key] = String(value)
      })
    }
    setConfig(initialConfig)
  })

  const updateMutation = useMutation({
    mutationFn: () => systemApi.updatePolicy(policy.id, { config }),
    onSuccess: () => {
      toast.success(t('toast.admin.policyConfigUpdated'))
      qc.invalidateQueries({ queryKey: ['admin-policies'] })
      onClose()
    },
  })

  const renderConfigField = (key: string, value: string | number | boolean) => {
    if (typeof value === 'boolean') {
      return (
        <div key={key} className="flex items-center justify-between">
          <Label className="text-xs text-zinc-400">{key}</Label>
          <button
            onClick={() => setConfig(prev => ({ ...prev, [key]: !prev[key] }))}
            className={`relative w-10 h-5 rounded-full transition-colors ${value ? 'bg-indigo-600' : 'bg-zinc-700'}`}
          >
            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${value ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </div>
      )
    }
    if (typeof value === 'number') {
      return (
        <div key={key}>
          <Label className="text-xs text-zinc-400">{key}</Label>
          <Input
            type="number"
            value={value}
            onChange={(e) => setConfig(prev => ({ ...prev, [key]: parseInt(e.target.value) || 0 }))}
            className="h-8 bg-zinc-900 border-zinc-800 text-xs"
          />
        </div>
      )
    }
    return (
      <div key={key}>
        <Label className="text-xs text-zinc-400">{key}</Label>
        <Input
          value={String(value)}
          onChange={(e) => setConfig(prev => ({ ...prev, [key]: e.target.value }))}
          className="h-8 bg-zinc-900 border-zinc-800 text-xs"
        />
      </div>
    )
  }

  return (
    <div className="mt-3 pt-3 border-t border-zinc-800 space-y-3">
      {Object.entries(config).map(([key, value]) => renderConfigField(key, value))}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose} className="h-7 text-xs">{t('views.admin.policies.cancel')}</Button>
        <Button
          onClick={() => updateMutation.mutate()}
          disabled={updateMutation.isPending}
          className="bg-indigo-600 hover:bg-indigo-500 text-white h-7 text-xs"
        >
          {updateMutation.isPending ? t('views.admin.policies.saving') : t('views.admin.policies.save')}
        </Button>
      </div>
    </div>
  )
}

export function AdminPolicies() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const { data: policies, isLoading } = useQuery({
    queryKey: ['admin-policies'],
    queryFn: () => systemApi.getPolicyList(),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: number; enabled: boolean }) =>
      systemApi.updatePolicyStatus(id, enabled),
    onSuccess: (_d, vars) => {
      toast.success(vars.enabled ? t('toast.admin.policyEnabled') : t('toast.admin.policyDisabled'))
      qc.invalidateQueries({ queryKey: ['admin-policies'] })
    },
  })

  const list = policies ?? []

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-zinc-100">{t('views.admin.policies.title')}</h1>
        <p className="text-xs text-zinc-400 mt-0.5">{t('views.admin.policies.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {isLoading ? (
          <div className="col-span-full text-center py-10 text-zinc-400 text-xs">{t('views.admin.policies.loading')}</div>
        ) : list.length === 0 ? (
          <div className="col-span-full text-center py-10 text-zinc-400 text-xs">{t('views.admin.policies.empty')}</div>
        ) : (
          list.map((p: PolicyItem) => {
            const riskCls = RISK_CLS[p.riskLevel] ?? RISK_CLS.LOW
            const riskText = t(`views.admin.policies.${RISK_KEY[p.riskLevel] ?? RISK_KEY.LOW}`)
            const isExpanded = expandedId === p.id
            return (
              <div key={p.id} className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-medium text-zinc-100 truncate">{p.name}</h3>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${riskCls}`}>{riskText}</span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1 font-mono">{p.scope}</p>
                    <p className="text-[10px] text-zinc-400 mt-1">{t('views.admin.policies.updatedAgo', { time: p.updatedAt ?? '-' })}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Can permission="policy:update" fallback={
                      <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${p.enabled ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
                        {p.enabled ? t('views.admin.policies.enabled') : t('views.admin.policies.disabled')}
                      </span>
                    }>
                      <button
                        onClick={() => toggleMutation.mutate({ id: p.id, enabled: !p.enabled })}
                        disabled={toggleMutation.isPending}
                        className={`relative w-10 h-5 rounded-full transition-colors shrink-0 ${p.enabled ? 'bg-indigo-600' : 'bg-zinc-700'}`}
                        title={p.enabled ? t('views.admin.policies.clickToDisable') : t('views.admin.policies.clickToEnable')}
                      >
                        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${p.enabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
                      </button>
                    </Can>
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : p.id)}
                      className="w-7 h-7 rounded border border-zinc-800 hover:border-zinc-600 text-zinc-400 inline-flex items-center justify-center transition-colors"
                      title={isExpanded ? t('views.admin.policies.collapseConfig') : t('views.admin.policies.expandConfig')}
                    >
                      {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  </div>
                </div>
                {isExpanded && (
                  <Can permission="policy:update" fallback={null}>
                    <PolicyConfigForm policy={p} onClose={() => setExpandedId(null)} />
                  </Can>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
