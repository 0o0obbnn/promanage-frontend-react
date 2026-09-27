import React from 'react'
import { useTranslation } from 'react-i18next'
import type { Project } from '@/types/project'
import { AlertTriangle, Clock } from 'lucide-react'

interface RiskAlertCardProps {
  riskProject?: Project | null
}

export const RiskAlertCard: React.FC<RiskAlertCardProps> = ({ riskProject }) => {
  const { t } = useTranslation()
  const actions = [
    t('views.project.risk.allocateResource'),
    t('views.project.risk.delayMilestone'),
    t('views.project.risk.callRetrospective')
  ]
  const burndownData = [100, 85, 90, 70, 65, 40, 20]

  return (
    <div
      className="flex flex-col lg:flex-row gap-6 p-6 bg-zinc-900/40 backdrop-blur-md border border-pink-500/25 rounded-xl text-zinc-100 min-h-[260px] overflow-hidden"
      style={{
        boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)'
      }}
    >
      {/* Left Content */}
      <div className="flex-1 flex flex-col gap-4">
        {/* Header */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-pink-500 shrink-0" />
            <h3 className="text-base font-semibold text-pink-400">
              {riskProject?.name || t('views.project.risk.defaultName')} • TOP RISK ALERT
            </h3>
          </div>
          <span className="text-[9px] font-mono text-zinc-400 tracking-widest uppercase">
            Telemetry Analysis & AI Diagnostics
          </span>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-3 gap-6 py-3 border-y border-zinc-800/80">
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-mono text-zinc-400 tracking-wider">HEALTH_INDEX</span>
            <span className="text-lg font-bold font-mono text-pink-400 tabular-nums">62%</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-mono text-zinc-400 tracking-wider">PROGRESS</span>
            <span className="text-lg font-bold font-mono text-zinc-100 tabular-nums">89%</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-mono text-zinc-400 tracking-wider">BUDGET_BURN</span>
            <span className="text-lg font-bold font-mono text-amber-500 tabular-nums">94%</span>
          </div>
        </div>

        {/* AI Assessment */}
        <div className="flex flex-col gap-3">
          <p className="text-xs text-zinc-300 leading-relaxed">
            <span className="text-pink-400 font-semibold mr-1">AI Risk Assessment:</span>
            {t('views.project.risk.assessment')}
          </p>
          <div className="flex gap-2">
            {actions.map((act) => (
              <button
                key={act}
                type="button"
                className="px-3 py-1 border border-zinc-850 hover:bg-zinc-900 text-zinc-200 rounded font-mono text-[10px] cursor-pointer transition-colors bg-transparent"
              >
                {act}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel: Burndown Chart */}
      <div className="w-full lg:w-[240px] border-t lg:border-t-0 lg:border-l border-zinc-850 pt-4 lg:pt-0 lg:pl-6 flex flex-col justify-between gap-4">
        <div>
          <span className="text-[9px] font-mono text-zinc-400 tracking-wider uppercase block mb-3">
            Burndown Velocity
          </span>
          <div className="flex items-end gap-1.5 h-24">
            {burndownData.map((height, i) => (
              <div
                key={i}
                className={`flex-1 rounded-sm transition-all duration-150 ${
                  i >= 5
                    ? 'bg-pink-500 hover:bg-pink-400 opacity-80 hover:opacity-100'
                    : 'bg-zinc-800 hover:bg-zinc-700 opacity-60 hover:opacity-100'
                }`}
                style={{ height: `${height}%` }}
                title={`Week ${i + 1}: ${height}%`}
              />
            ))}
          </div>
          <div className="flex justify-between mt-1 text-[9px] font-mono text-zinc-400">
            <span>W12</span>
            <span>W18</span>
          </div>
        </div>

        {/* Last Intervention */}
        <div className="flex items-center gap-2 p-2.5 bg-zinc-900/60 border border-zinc-850 rounded-lg">
          <Clock className="w-4 h-4 text-pink-500 shrink-0" />
          <span className="text-xs text-zinc-300">{t('views.project.risk.lastIntervention')}</span>
        </div>
      </div>
    </div>
  )
}
export default RiskAlertCard
