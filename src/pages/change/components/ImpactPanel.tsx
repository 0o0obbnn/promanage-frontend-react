import React from 'react'
import { useTranslation } from 'react-i18next'
import type { ChangeImpact } from '@/types/change'
import { ShieldAlert, RefreshCw, Layers } from 'lucide-react'

interface ImpactPanelProps {
  impact: ChangeImpact
}

export const ImpactPanel: React.FC<ImpactPanelProps> = ({ impact }) => {
  const { t } = useTranslation()
  const isStructuredImpactEnabled = !!import.meta.env.VITE_FEATURE_STRUCTURED_IMPACT

  return (
    <div
      className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 space-y-6"
      style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
    >
      <div>
        <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2 mb-3">
          <Layers size={16} className="text-indigo-400" />
          {t('views.change.impactTitle')}
        </h3>

        {isStructuredImpactEnabled && (
          <div className="bg-zinc-950/50 border border-zinc-800/50 rounded-lg p-3 mb-3">
            <span className="text-[10px] text-zinc-400 block mb-1 font-mono">[FEATURE: STRUCTURED_IMPACT ACTIVE]</span>
            <div className="text-xs text-zinc-400">
              {t('views.change.structuredImpactHint')}
            </div>
          </div>
        )}

        <div className="text-sm text-zinc-300 bg-zinc-950/20 border border-zinc-850 p-4 rounded-lg whitespace-pre-wrap leading-relaxed">
          {impact.impactAnalysis || t('views.change.noImpactAnalysis')}
        </div>
      </div>

      {impact.rollbackPlan && (
        <div>
          <h4 className="text-xs font-semibold text-zinc-450 flex items-center gap-1.5 mb-2">
            <RefreshCw size={14} className="text-amber-500" />
            {t('views.change.rollbackTitle')}
          </h4>
          <div className="text-sm text-zinc-400 bg-zinc-950/20 border border-zinc-850 p-4 rounded-lg whitespace-pre-wrap leading-relaxed">
            {impact.rollbackPlan}
          </div>
        </div>
      )}

      {impact.testStrategy && (
        <div>
          <h4 className="text-xs font-semibold text-zinc-450 flex items-center gap-1.5 mb-2">
            <ShieldAlert size={14} className="text-emerald-500" />
            {t('views.change.testStrategyTitle')}
          </h4>
          <div className="text-sm text-zinc-400 bg-zinc-950/20 border border-zinc-850 p-4 rounded-lg whitespace-pre-wrap leading-relaxed">
            {impact.testStrategy}
          </div>
        </div>
      )}
    </div>
  )
}
