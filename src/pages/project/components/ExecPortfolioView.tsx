import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PortfolioGroup } from '@/types/project'

interface ExecPortfolioViewProps {
  portfolioGroups: PortfolioGroup[]
  onClickProject: (id: number) => void
}

export const ExecPortfolioView: React.FC<ExecPortfolioViewProps> = ({
  portfolioGroups = [],
  onClickProject
}) => {
  const { t } = useTranslation()
  const [activeDimension, setActiveDimension] = useState<'risk' | 'progress' | 'budget'>('risk')

  return (
    <div className="flex flex-col gap-6">
      {/* Dimension Selector Console */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-4 sm:px-6 shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]">
        <span className="text-[10px] font-mono text-zinc-400 tracking-widest select-none uppercase">
          // DIMENSION_SELECTOR • {t('views.project.portfolio.dimensionSelector')}
        </span>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => setActiveDimension('risk')}
            className={`px-4 py-1.5 rounded-md border text-xs font-mono transition-all duration-200 cursor-pointer ${
              activeDimension === 'risk'
                ? 'bg-zinc-900 border-indigo-500 text-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.15)] font-semibold'
                : 'bg-zinc-950/40 border-zinc-850 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
            }`}
          >
            ● {t('views.project.portfolio.riskHealth')} RISK
          </button>
          <button
            onClick={() => setActiveDimension('progress')}
            className={`px-4 py-1.5 rounded-md border text-xs font-mono transition-all duration-200 cursor-pointer ${
              activeDimension === 'progress'
                ? 'bg-zinc-900 border-indigo-500 text-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.15)] font-semibold'
                : 'bg-zinc-950/40 border-zinc-850 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
            }`}
          >
            ▲ {t('views.project.portfolio.progress')} PROGRESS
          </button>
          <button
            onClick={() => setActiveDimension('budget')}
            className={`px-4 py-1.5 rounded-md border text-xs font-mono transition-all duration-200 cursor-pointer ${
              activeDimension === 'budget'
                ? 'bg-zinc-900 border-indigo-500 text-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.15)] font-semibold'
                : 'bg-zinc-950/40 border-zinc-850 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
            }`}
          >
            ◆ {t('views.project.portfolio.budget')} BUDGET
          </button>
        </div>
      </div>

      {/* Portfolio Groups List */}
      <div className="space-y-8">
        {portfolioGroups.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-zinc-800 rounded-xl bg-zinc-900/10">
            <p className="text-sm text-zinc-400 font-mono">{t('views.project.portfolio.noData')}</p>
          </div>
        ) : (
          portfolioGroups.map((g) => (
            <div key={g.portfolioId} className="flex flex-col gap-4">
              <div className="flex items-baseline gap-3 border-b border-zinc-800/80 pb-2">
                <h3 className="text-lg font-semibold text-zinc-100">{g.name}</h3>
                <span className="text-[10px] font-mono text-zinc-400 uppercase select-none">
                  {g.projects.length}{t('views.project.portfolio.projectCount')}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {g.projects.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => onClickProject(p.id)}
                    className="group flex flex-col justify-between p-5 bg-zinc-900/40 backdrop-blur-md border border-zinc-850 hover:border-zinc-700 rounded-xl cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/20"
                    style={{
                      boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)'
                    }}
                  >
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-[10px] font-mono text-zinc-400 tracking-wider uppercase select-none">
                        PROJ-00{p.id}
                      </span>
                      <span className="text-zinc-400 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all duration-200 text-xs">
                        ➔
                      </span>
                    </div>

                    <h4 className="text-sm font-semibold text-zinc-100 group-hover:text-white transition-colors mb-4 truncate">
                      {p.name}
                    </h4>

                    <div className="border-t border-dashed border-zinc-850 pt-3">
                      {/* Risk Dimension */}
                      {activeDimension === 'risk' && (
                        <div className="flex flex-col gap-2">
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-zinc-400">{t('views.project.portfolio.healthAssessment')}</span>
                            <span className="font-semibold font-mono text-zinc-200">{p.healthScore}</span>
                          </div>
                          <div className="flex justify-end mt-1.5">
                            <span
                              className={`text-[9px] font-mono font-medium px-2 py-0.5 rounded-full tracking-wider border select-none ${
                                p.riskFlag
                                  ? 'bg-pink-500/10 border-pink-500/20 text-pink-400'
                                  : 'bg-green-500/10 border-green-500/20 text-green-400'
                              }`}
                            >
                              {p.riskFlag ? '▲ AT RISK' : '✓ HEALTHY'}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Progress Dimension */}
                      {activeDimension === 'progress' && (
                        <div className="flex flex-col gap-2">
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-zinc-400">{t('views.project.portfolio.deliveryProgress')}</span>
                            <span className="font-semibold font-mono text-zinc-200 tabular-nums">{p.progressPct}%</span>
                          </div>
                          <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden mt-1.5">
                            <div
                              className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                              style={{ width: `${p.progressPct}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Budget Dimension */}
                      {activeDimension === 'budget' && (
                        <div className="flex flex-col gap-2">
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-zinc-400">{t('views.project.portfolio.budgetExecution')}</span>
                            <span className="font-semibold font-mono text-zinc-200 tabular-nums">{p.budgetUsedPct}%</span>
                          </div>
                          <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden mt-1.5">
                            <div
                              className="h-full bg-sky-500 rounded-full transition-all duration-500"
                              style={{ width: `${p.budgetUsedPct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
export default ExecPortfolioView
