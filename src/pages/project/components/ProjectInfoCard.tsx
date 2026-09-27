import React from 'react'
import { useTranslation } from 'react-i18next'
import type { Project } from '@/types/project'
import { ProjectStatus, ProjectPriority, ProjectType } from '@/types/project'
import { getStatusText } from '@/pages/project/components/utils'
import { format } from 'date-fns'
import { Edit, FolderOpen } from 'lucide-react'

interface ProjectInfoCardProps {
  project: Project
  onEdit: () => void
}

export const ProjectInfoCard: React.FC<ProjectInfoCardProps> = ({ project, onEdit }) => {
  const { t } = useTranslation()
  const getStatusBadgeStyles = (status: ProjectStatus) => {
    switch (status) {
      case ProjectStatus.PLANNING:
        return 'bg-zinc-800/60 border-zinc-700 text-zinc-300'
      case ProjectStatus.ACTIVE:
        return 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400'
      case ProjectStatus.COMPLETED:
        return 'bg-green-500/10 border-green-500/20 text-green-400'
      case ProjectStatus.ARCHIVED:
        return 'bg-amber-500/10 border-amber-500/20 text-amber-400'
      case ProjectStatus.SUSPENDED:
        return 'bg-pink-500/10 border-pink-500/20 text-pink-400'
    }
  }

  const getPriorityBadgeStyles = (priority: ProjectPriority) => {
    switch (priority) {
      case ProjectPriority.LOW:
        return 'bg-zinc-800/60 border-zinc-700 text-zinc-400'
      case ProjectPriority.MEDIUM:
        return 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
      case ProjectPriority.HIGH:
        return 'bg-amber-500/10 border-amber-500/20 text-amber-400'
      case ProjectPriority.URGENT:
        return 'bg-pink-500/10 border-pink-500/20 text-pink-400'
    }
  }

  const getPriorityText = (priority: ProjectPriority) => {
    switch (priority) {
      case ProjectPriority.LOW:
        return t('views.project.modals.priorityLow')
      case ProjectPriority.MEDIUM:
        return t('views.project.modals.priorityMedium')
      case ProjectPriority.HIGH:
        return t('views.project.modals.priorityHigh')
      case ProjectPriority.URGENT:
        return t('views.project.modals.priorityUrgent')
    }
  }

  const getTypeText = (type: ProjectType) => {
    switch (type) {
      case ProjectType.WEB:
        return t('views.project.modals.typeWeb')
      case ProjectType.APP:
        return t('views.project.modals.typeApp')
      case ProjectType.SYSTEM:
        return t('views.project.modals.typeSystem')
      case ProjectType.OTHER:
        return t('views.project.modals.typeOther')
    }
  }

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-'
    try {
      return format(new Date(dateStr), 'yyyy-MM-dd')
    } catch {
      return dateStr
    }
  }

  const formatDateTime = (dateStr: string) => {
    try {
      return format(new Date(dateStr), 'yyyy-MM-dd HH:mm:ss')
    } catch {
      return dateStr
    }
  }

  return (
    <div
      className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5"
      style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
    >
      <div className="flex justify-between items-center border-b border-zinc-850 pb-4 mb-4">
        <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
          <FolderOpen size={16} className="text-zinc-400" />
          {t('views.project.modals.infoTitle')}
        </h3>
        <button
          onClick={onEdit}
          className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors border-none bg-transparent cursor-pointer"
        >
          <Edit size={13} />
          {t('views.project.modals.editAction')}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">{t('views.project.modals.nameLabel')}</span>
          <span className="text-zinc-200 font-medium truncate">{project.name}</span>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">{t('views.project.modals.codeLabel')}</span>
          <div>
            <span className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-mono font-medium text-[10px]">
              {project.code}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">{t('views.project.modals.statusLabel')}</span>
          <div>
            <span className={`inline-block px-2 py-0.5 rounded border font-mono font-medium text-[10px] ${getStatusBadgeStyles(project.status)}`}>
              {getStatusText(project.status)}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">{t('views.project.modals.priorityLabel')}</span>
          <div>
            {project.priority ? (
              <span className={`inline-block px-2 py-0.5 rounded border font-mono font-medium text-[10px] ${getPriorityBadgeStyles(project.priority)}`}>
                {getPriorityText(project.priority)}
              </span>
            ) : (
              <span className="text-zinc-400">-</span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">{t('views.project.modals.typeLabel')}</span>
          <div>
            {project.type ? (
              <span className="px-2 py-0.5 rounded bg-zinc-800/80 border border-zinc-700 text-zinc-300 font-mono text-[10px]">
                {getTypeText(project.type)}
              </span>
            ) : (
              <span className="text-zinc-400">-</span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">{t('views.project.modals.ownerLabel')}</span>
          <span className="text-zinc-200 font-medium truncate">
            {project.ownerName || t('views.project.modals.unassigned')}
          </span>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">{t('views.project.modals.planStartLabel')}</span>
          <span className="text-zinc-300 font-mono">{formatDate(project.startDate)}</span>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">{t('views.project.modals.planEndLabel')}</span>
          <span className="text-zinc-300 font-mono">{formatDate(project.endDate)}</span>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">{t('views.project.modals.createdAtLabel')}</span>
          <span className="text-zinc-350 font-mono">{formatDateTime(project.createdAt)}</span>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">{t('views.project.modals.updatedAtLabel')}</span>
          <span className="text-zinc-350 font-mono">{formatDateTime(project.updatedAt)}</span>
        </div>

        <div className="sm:col-span-2 flex flex-col gap-1.5 p-3 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">{t('views.project.modals.descLabel')}</span>
          <p className="text-zinc-300 leading-relaxed whitespace-pre-wrap word-break break-all">
            {project.description || t('views.project.modals.noDescription')}
          </p>
        </div>
      </div>
    </div>
  )
}
export default ProjectInfoCard
