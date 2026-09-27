import React from 'react'
import { Activity, KeyRound, ShieldCheck, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import BentoCell from '../components/BentoCell'
import MetricValue from '../components/MetricValue'

type SignalDef = { labelKey: string; valueKey: string; tone: string }
type GovernanceDef = { titleKey: string; metaKey: string }

const SIGNALS: SignalDef[] = [
  { labelKey: 'signalAuth', valueKey: 'statusNormal', tone: 'text-emerald-400' },
  { labelKey: 'signalAudit', valueKey: 'statusNormal', tone: 'text-emerald-400' },
  { labelKey: 'signalSearch', valueKey: 'statusReview', tone: 'text-amber-400' },
  { labelKey: 'signalNotification', valueKey: 'statusDegraded', tone: 'text-amber-400' },
]

const GOVERNANCE_QUEUE: GovernanceDef[] = [
  { titleKey: 'governanceSensitivePerm', metaKey: 'governanceSensitivePermMeta' },
  { titleKey: 'governanceFailedLogin', metaKey: 'governanceFailedLoginMeta' },
  { titleKey: 'governanceRoleMatrix', metaKey: 'governanceRoleMatrixMeta' },
]

export const AdminWorkbench = () => {
  const { t } = useTranslation()

  return (
    <section className="space-y-6" aria-label={t('views.dashboard.adminWorkbench.title')}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
            SYSTEM ADMIN
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-wide text-zinc-100">
            {t('views.dashboard.adminWorkbench.title')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
            {t('views.dashboard.adminWorkbench.subtitle')}
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <BentoCell>
          <MetricValue value="128" label={t('views.dashboard.adminWorkbench.activeUsers')} icon={<Users size={16} />} />
        </BentoCell>
        <BentoCell>
          <MetricValue value="14" label={t('views.dashboard.adminWorkbench.roleTemplates')} icon={<KeyRound size={16} />} />
        </BentoCell>
        <BentoCell>
          <MetricValue value="6" label={t('views.dashboard.adminWorkbench.auditAnomalies')} icon={<ShieldCheck size={16} />} trend={{ value: '+2', direction: 'up' }} />
        </BentoCell>
        <BentoCell>
          <MetricValue value="91%" label={t('views.dashboard.adminWorkbench.configHealth')} icon={<Activity size={16} />} trend={{ value: '-3%', direction: 'down' }} />
        </BentoCell>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <BentoCell title={t('views.dashboard.adminWorkbench.governanceTodo')} subtitle={t('views.dashboard.adminWorkbench.governanceSubtitle')}>
          <div className="space-y-3">
            {GOVERNANCE_QUEUE.map((item) => (
              <div key={item.titleKey} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/40 px-4 py-3">
                <span className="text-sm font-medium text-zinc-200">{t(`views.dashboard.adminWorkbench.${item.titleKey}`)}</span>
                <span className="font-mono text-xs text-zinc-400">{t(`views.dashboard.adminWorkbench.${item.metaKey}`)}</span>
              </div>
            ))}
          </div>
        </BentoCell>

        <BentoCell title={t('views.dashboard.adminWorkbench.systemSignals')} subtitle={t('views.dashboard.adminWorkbench.signalsSubtitle')}>
          <div className="space-y-3">
            {SIGNALS.map((signal) => (
              <div key={signal.labelKey} className="flex items-center justify-between border-b border-zinc-800/70 pb-3 last:border-b-0 last:pb-0">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400">{t(`views.dashboard.adminWorkbench.${signal.labelKey}`)}</span>
                <span className={`text-sm font-semibold ${signal.tone}`}>{t(`views.dashboard.adminWorkbench.${signal.valueKey}`)}</span>
              </div>
            ))}
          </div>
        </BentoCell>
      </div>
    </section>
  )
}

export default AdminWorkbench
