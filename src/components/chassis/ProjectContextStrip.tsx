import React from 'react'
import { useParams } from 'react-router-dom'

interface ProjectContextStripProps {
  projectId?: string | number
  mode?: 'compact' | 'full'
  extra?: React.ReactNode
}

export const ProjectContextStrip = ({
  projectId,
  mode = 'compact',
  extra
}: ProjectContextStripProps) => {
  const params = useParams()
  const resolvedProjectId = projectId || params.projectId

  // Mock project list since projectStore will be migrated in Phase 3
  const mockProject = resolvedProjectId ? {
    id: Number(resolvedProjectId),
    name: `ProManage Project Alpha (${resolvedProjectId})`,
    progress: 75
  } : null

  if (!mockProject) return null

  return (
    <div className={`flex items-center gap-4 px-6 py-3 bg-zinc-900/40 border-b border-zinc-800/80 h-10 shrink-0 ${
      mode === 'compact' ? 'gap-2' : ''
    }`}>
      <div className="flex items-center gap-1.5 text-xs">
        <span className="text-zinc-400">workspace</span>
        <span className="text-zinc-400">›</span>
        <span className="text-zinc-200 font-medium">{mockProject.name}</span>
      </div>

      {mode === 'full' && (
        <div className="flex items-center gap-2 ml-auto">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-medium border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            健康
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 text-[10px] font-medium border border-zinc-700/50">
            进度 {mockProject.progress}%
          </span>
        </div>
      )}

      <div className="flex items-center gap-2 ml-auto">
        {extra}
        <button className="px-2 py-0.5 border border-zinc-800 hover:border-zinc-700 hover:text-zinc-100 rounded text-zinc-400 text-xs cursor-pointer transition-all bg-transparent" type="button">
          切换项目
        </button>
      </div>
    </div>
  )
}
export default ProjectContextStrip
