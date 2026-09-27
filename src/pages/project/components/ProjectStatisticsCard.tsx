import React from 'react'
import { useTranslation } from 'react-i18next'
import type { ProjectStatistics } from '@/types/project'
import { Activity, Users } from 'lucide-react'

interface ProjectStatisticsCardProps {
  statistics?: ProjectStatistics | null
  loading?: boolean
}

export const ProjectStatisticsCard: React.FC<ProjectStatisticsCardProps> = ({
  statistics = null,
  loading = false
}) => {
  const { t } = useTranslation()
  const completionRate = React.useMemo(() => {
    if (!statistics || statistics.totalTasks === 0) {
      return 0
    }
    return Math.round((statistics.completedTasks / statistics.totalTasks) * 100)
  }, [statistics])

  const getProgressColorClass = (progress: number) => {
    if (progress < 30) return 'bg-pink-500'
    if (progress < 70) return 'bg-amber-500'
    return 'bg-green-500'
  }

  if (loading) {
    return (
      <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 flex flex-col items-center justify-center min-h-[200px]">
        <div className="w-6 h-6 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
        <p className="text-xs text-zinc-400 font-mono mt-3">{t('views.project.stats.loading')}</p>
      </div>
    )
  }

  if (!statistics) {
    return (
      <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 text-center min-h-[160px] flex flex-col justify-center">
        <p className="text-zinc-400 text-xs font-mono">{t('views.project.stats.noData')}</p>
      </div>
    )
  }

  return (
    <div
      className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 space-y-5"
      style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
    >
      <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2 border-b border-zinc-850 pb-3">
        <Activity size={16} className="text-zinc-400" />
        {t('views.project.stats.title')}
      </h3>

      {/* Task Stats Section */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold text-zinc-400 flex items-center gap-1.5 font-mono select-none uppercase">
          // TASK_STATISTICS
        </h4>
        <div className="grid grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1 p-2.5 bg-zinc-950/40 border border-zinc-900 rounded-lg">
            <span className="text-[9px] font-mono text-zinc-400 tracking-wider">{t('views.project.stats.totalTasks')}</span>
            <span className="text-lg font-bold font-mono text-indigo-400 tabular-nums">
              {statistics.totalTasks}
            </span>
          </div>
          <div className="flex flex-col gap-1 p-2.5 bg-zinc-950/40 border border-zinc-900 rounded-lg">
            <span className="text-[9px] font-mono text-zinc-400 tracking-wider">{t('views.project.stats.completed')}</span>
            <span className="text-lg font-bold font-mono text-green-400 tabular-nums">
              {statistics.completedTasks}
            </span>
          </div>
          <div className="flex flex-col gap-1 p-2.5 bg-zinc-950/40 border border-zinc-900 rounded-lg">
            <span className="text-[9px] font-mono text-zinc-400 tracking-wider">{t('views.project.stats.inProgress')}</span>
            <span className="text-lg font-bold font-mono text-amber-500 tabular-nums">
              {statistics.inProgressTasks}
            </span>
          </div>
          <div className="flex flex-col gap-1 p-2.5 bg-zinc-950/40 border border-zinc-900 rounded-lg">
            <span className="text-[9px] font-mono text-zinc-400 tracking-wider">{t('views.project.stats.todo')}</span>
            <span className="text-lg font-bold font-mono text-zinc-400 tabular-nums">
              {statistics.todoTasks || 0}
            </span>
          </div>
        </div>

        {/* Task Completion Progress */}
        <div className="space-y-1.5 pt-2">
          <div className="flex justify-between items-center text-xs">
            <span className="text-zinc-400 text-[11px] font-mono">{t('views.project.stats.completionRate')}</span>
            <span className="text-zinc-100 font-semibold font-mono tracking-wider tabular-nums">
              {completionRate}%
            </span>
          </div>
          <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${getProgressColorClass(completionRate)}`}
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>
      </div>

      <hr className="border-zinc-850" />

      {/* Documents Stats Section */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold text-zinc-400 flex items-center gap-1.5 font-mono select-none uppercase">
          // DOCUMENTS
        </h4>
        <div className="grid grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1 p-2.5 bg-zinc-950/40 border border-zinc-900 rounded-lg">
            <span className="text-[9px] font-mono text-zinc-400 tracking-wider">{t('views.project.stats.totalDocuments')}</span>
            <span className="text-lg font-bold font-mono text-indigo-400 tabular-nums">
              {statistics.totalDocuments}
            </span>
          </div>
          <div className="flex flex-col gap-1 p-2.5 bg-zinc-950/40 border border-zinc-900 rounded-lg">
            <span className="text-[9px] font-mono text-zinc-400 tracking-wider">{t('views.project.stats.recentUpdate')}</span>
            <span className="text-lg font-bold font-mono text-green-400 tabular-nums">
              {statistics.recentDocuments || 0}
            </span>
          </div>
        </div>
      </div>

      <hr className="border-zinc-850" />

      {/* Members Stats Section */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold text-zinc-400 flex items-center gap-1.5 font-mono select-none uppercase">
          // TEAM_MEMBERS
        </h4>
        <div className="flex items-center gap-3 p-3 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
            <Users size={16} className="text-indigo-400" />
          </div>
          <div>
            <span className="text-[9px] font-mono text-zinc-400 tracking-wider uppercase block select-none">
              {t('views.project.stats.teamTotal')}
            </span>
            <span className="text-lg font-bold font-mono text-zinc-100 tabular-nums leading-none">
              {statistics.totalMembers} {t('views.project.stats.peopleUnit')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
export default ProjectStatisticsCard
