import React from 'react'
import { useTranslation } from 'react-i18next'
import type { Project } from '@/types/project'
import { getProjectHealth } from '@/pages/project/components/utils'
import { Folder, Users, FileText, CheckSquare } from 'lucide-react'

interface ProjectBentoCardProps {
  project: Project
  onClick: (project: Project) => void
  colSpan?: number
}

export const ProjectBentoCard: React.FC<ProjectBentoCardProps> = ({
  project,
  onClick,
  colSpan = 6
}) => {
  const { t } = useTranslation()
  const health = getProjectHealth(project)
  const progress = project.progress || 0

  return (
    <div
      onClick={() => onClick(project)}
      className="group relative flex flex-col justify-between p-5 bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 hover:border-zinc-700/80 rounded-xl cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/20 overflow-hidden"
      style={{
        gridColumn: `span ${colSpan} / span ${colSpan}`,
        boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)'
      }}
    >
      {/* Decorative dynamic background glow on hover */}
      <span
        className="absolute -right-8 -top-8 w-24 h-24 rounded-full blur-2xl opacity-0 group-hover:opacity-10 transition-opacity duration-300 pointer-events-none"
        style={{ backgroundColor: health.color }}
      />

      {/* Top Section */}
      <div className="flex justify-between items-start gap-3 mb-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-zinc-100 group-hover:text-white transition-colors truncate">
            {project.name}
          </h3>
          <p className="text-[10px] font-mono text-zinc-400 mt-1 tracking-wider uppercase select-none">
            {project.code} • {project.ownerName || t('views.project.common.unallocated')} PM
          </p>
        </div>
        <span
          className="text-[10px] font-mono font-medium px-2.5 py-0.5 rounded border tracking-wider select-none shrink-0"
          style={{
            color: health.color,
            backgroundColor: health.bgColor,
            borderColor: health.borderColor
          }}
        >
          {health.label}
        </span>
      </div>

      {/* Progress Section */}
      <div className="space-y-1.5 mb-5">
        <div className="flex justify-between items-center text-xs">
          <span className="text-zinc-400 font-mono text-[11px]">ProgressMeter</span>
          <span className="text-zinc-100 font-semibold font-mono tracking-wider tabular-nums">{progress}%</span>
        </div>
        <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${progress}%`,
              backgroundColor: health.color
            }}
          />
        </div>
      </div>

      {/* Footer Metrics Stats */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-3.5 border-t border-zinc-800/80 text-[11px]">
        <div className="flex justify-between items-center py-0.5 border-b border-zinc-800/40 pb-1.5">
          <span className="text-zinc-400 flex items-center gap-1.5">
            <CheckSquare size={12} className="text-zinc-400" />
            {t('views.project.common.task')}
          </span>
          <span className="text-zinc-200 font-semibold font-mono tabular-nums">
            {project.taskCount || 0}/{ (project.taskCount || 0) + 13 }
          </span>
        </div>
        <div className="flex justify-between items-center py-0.5 border-b border-zinc-800/40 pb-1.5">
          <span className="text-zinc-400 flex items-center gap-1.5">
            <Folder size={12} className="text-zinc-400" />
            {t('views.project.common.defect')}
          </span>
          <span
            className={`font-semibold font-mono tabular-nums ${
              (project.taskCount || 0) > 10 ? 'text-pink-400' : 'text-zinc-200'
            }`}
          >
            {Math.floor((project.taskCount || 0) * 0.2)}
          </span>
        </div>
        <div className="flex justify-between items-center py-0.5">
          <span className="text-zinc-400 flex items-center gap-1.5">
            <FileText size={12} className="text-zinc-400" />
            {t('views.project.common.document')}
          </span>
          <span className="text-zinc-200 font-semibold font-mono tabular-nums">
            {project.documentCount || 0}
          </span>
        </div>
        <div className="flex justify-between items-center py-0.5">
          <span className="text-zinc-400 flex items-center gap-1.5">
            <Users size={12} className="text-zinc-400" />
            {t('views.project.common.team')}
          </span>
          <span className="text-zinc-200 font-semibold font-mono tabular-nums">
            {project.memberCount || 0}{t('views.project.common.people')}
          </span>
        </div>
      </div>
    </div>
  )
}
export default ProjectBentoCard
