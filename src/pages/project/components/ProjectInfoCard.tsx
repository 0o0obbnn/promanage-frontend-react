import React from 'react'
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
        return '低优先级'
      case ProjectPriority.MEDIUM:
        return '中优先级'
      case ProjectPriority.HIGH:
        return '高优先级'
      case ProjectPriority.URGENT:
        return '紧急'
    }
  }

  const getTypeText = (type: ProjectType) => {
    switch (type) {
      case ProjectType.WEB:
        return 'Web项目'
      case ProjectType.APP:
        return '移动应用'
      case ProjectType.SYSTEM:
        return '系统软件'
      case ProjectType.OTHER:
        return '其他'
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
          项目信息
        </h3>
        <button
          onClick={onEdit}
          className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors border-none bg-transparent cursor-pointer"
        >
          <Edit size={13} />
          编辑
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">项目名称</span>
          <span className="text-zinc-200 font-medium truncate">{project.name}</span>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">项目编码</span>
          <div>
            <span className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-mono font-medium text-[10px]">
              {project.code}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">项目状态</span>
          <div>
            <span className={`inline-block px-2 py-0.5 rounded border font-mono font-medium text-[10px] ${getStatusBadgeStyles(project.status)}`}>
              {getStatusText(project.status)}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">优先级</span>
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
          <span className="text-zinc-400 font-mono text-[10px] uppercase">项目类型</span>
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
          <span className="text-zinc-400 font-mono text-[10px] uppercase">所有者 PM</span>
          <span className="text-zinc-200 font-medium truncate">
            {project.ownerName || '未分配'}
          </span>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">计划开始</span>
          <span className="text-zinc-300 font-mono">{formatDate(project.startDate)}</span>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">计划结束</span>
          <span className="text-zinc-300 font-mono">{formatDate(project.endDate)}</span>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">创建时间</span>
          <span className="text-zinc-350 font-mono">{formatDateTime(project.createdAt)}</span>
        </div>

        <div className="flex flex-col gap-1 p-2 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">更新时间</span>
          <span className="text-zinc-350 font-mono">{formatDateTime(project.updatedAt)}</span>
        </div>

        <div className="sm:col-span-2 flex flex-col gap-1.5 p-3 bg-zinc-950/40 border border-zinc-900 rounded-lg">
          <span className="text-zinc-400 font-mono text-[10px] uppercase">项目描述</span>
          <p className="text-zinc-300 leading-relaxed whitespace-pre-wrap word-break break-all">
            {project.description || '暂无项目描述'}
          </p>
        </div>
      </div>
    </div>
  )
}
export default ProjectInfoCard
