import React from 'react'
import type { ProjectActivity } from '@/types/project'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { FilePlus, Edit, Trash2, UserPlus, CheckCircle, Clock } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

interface ProjectActivityTimelineProps {
  activities: ProjectActivity[]
  loading?: boolean
}

export const ProjectActivityTimeline: React.FC<ProjectActivityTimelineProps> = ({
  activities = [],
  loading = false
}) => {
  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'create':
        return <FilePlus size={13} className="text-green-400" />
      case 'update':
        return <Edit size={13} className="text-indigo-400" />
      case 'delete':
        return <Trash2 size={13} className="text-pink-400" />
      case 'member_add':
        return <UserPlus size={13} className="text-purple-400" />
      case 'task_complete':
        return <CheckCircle size={13} className="text-green-400" />
      default:
        return <Clock size={13} className="text-zinc-500" />
    }
  }

  const getActivityColorClass = (type: string) => {
    switch (type) {
      case 'create':
      case 'task_complete':
        return 'bg-green-500/10 border-green-500/20'
      case 'update':
        return 'bg-indigo-500/10 border-indigo-500/20'
      case 'delete':
        return 'bg-pink-500/10 border-pink-500/20'
      case 'member_add':
        return 'bg-purple-500/10 border-purple-500/20'
      default:
        return 'bg-zinc-800 border-zinc-700'
    }
  }

  const getActivityText = (type: string): string => {
    const textMap: Record<string, string> = {
      create: '创建了项目',
      update: '更新了项目信息',
      delete: '删除了项目',
      member_add: '添加了成员',
      member_remove: '移除了成员',
      task_create: '创建了任务',
      task_update: '更新了任务',
      task_complete: '完成了任务',
      document_create: '创建了文档',
      document_update: '更新了文档',
      comment_add: '添加了评论',
    }
    return textMap[type] ?? '执行了操作'
  }

  const formatTime = (dateStr: string): string => {
    try {
      return formatDistanceToNow(new Date(dateStr), {
        addSuffix: true,
        locale: zhCN
      })
    } catch {
      return dateStr
    }
  }

  if (loading) {
    return (
      <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 flex flex-col items-center justify-center min-h-[160px]">
        <div className="w-6 h-6 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
        <p className="text-xs text-zinc-500 font-mono mt-3">活动加载中...</p>
      </div>
    )
  }

  return (
    <div
      className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5"
      style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
    >
      <h3 className="text-sm font-semibold text-zinc-200 border-b border-zinc-850 pb-4 mb-4 select-none">
        最近活动
      </h3>

      {activities.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-zinc-500 text-xs font-mono">暂无活动记录</p>
        </div>
      ) : (
        <div className="flex flex-col gap-6 relative pl-3.5 border-l border-zinc-850/80 ml-2 py-1.5">
          {activities.map((act) => {
            const initials = (act.userName || act.username || 'U').slice(0, 2).toUpperCase()
            return (
              <div key={act.id} className="relative flex flex-col gap-2">
                {/* Timeline Dot Indicator */}
                <div
                  className={`absolute -left-6.5 top-0.5 w-6 h-6 rounded-full border flex items-center justify-center bg-zinc-950 ${getActivityColorClass(
                    act.type
                  )}`}
                >
                  {getActivityIcon(act.type)}
                </div>

                {/* User & Time Header */}
                <div className="flex justify-between items-center text-xs leading-none">
                  <div className="flex items-center gap-2">
                    <Avatar className="w-5.5 h-5.5 border border-zinc-850 shrink-0">
                      <AvatarFallback className="bg-zinc-800 text-zinc-350 text-[9px] font-medium leading-none">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="font-semibold text-zinc-250">
                      {act.userName || act.username}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500 tracking-wider">
                    {formatTime(act.createdAt)}
                  </span>
                </div>

                {/* Content description */}
                <div className="text-xs text-zinc-300 leading-normal pl-7">
                  <span className="text-indigo-400 font-medium mr-1.5">
                    {getActivityText(act.type)}
                  </span>
                  <span className="text-zinc-400">
                    {act.description}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
export default ProjectActivityTimeline
