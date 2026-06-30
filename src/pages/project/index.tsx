import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, LayoutGrid, Kanban } from 'lucide-react'
import { useEffectiveRole } from '@/hooks/useEffectiveRole'
import { useProjects, useCreateProject, useUpdateProject } from '@/hooks/useProject'
import { Can } from '@/components/common/Can'
import { projectApi } from '@/api/modules/project'
import { useQuery } from '@tanstack/react-query'
import type { Project } from '@/types/project'
import { ProjectStatus } from '@/types/project'
import { Button } from '@/components/ui/button'
import {
  TelemetryStrip,
  TelemetryNode
} from './components/TelemetryStrip'
import { ProjectBentoCard } from './components/ProjectBentoCard'
import { RiskAlertCard } from './components/RiskAlertCard'
import { AIInsightPanel } from './components/AIInsightPanel'
import { ActivityTimeline } from './components/ActivityTimeline'
import { ExecPortfolioView } from './components/ExecPortfolioView'
import { ProjectFormModal } from './components/ProjectFormModal'
import {
  calculateMetrics,
  mockAIInsights,
  mockTimelineEvents,
  AIInsight
} from './components/utils'

export const ProjectList = () => {
  const navigate = useNavigate()
  const effectiveRole = useEffectiveRole()

  const isExecOrAdmin = React.useMemo(() => {
    return ['EXECUTIVE', 'SUPER_ADMIN'].includes(effectiveRole)
  }, [effectiveRole])

  // View state
  const [currentView, setCurrentView] = useState<'list' | 'portfolio'>('list')
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'completed'>('all')

  // Pagination & filter state
  const [page, setPage] = useState(1)
  const pageSize = 12

  // Dialog State
  const [formOpen, setFormOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)

  // Sync current view with role changes
  useEffect(() => {
    setCurrentView(isExecOrAdmin ? 'portfolio' : 'list')
  }, [isExecOrAdmin])

  // Fetch list of projects
  const { data: projectPage, isLoading: isListLoading } = useProjects({
    page,
    pageSize,
  })

  // Fetch portfolios if executive/admin
  const { data: portfolioData, isLoading: isPortfolioLoading } = useQuery({
    queryKey: ['project-portfolio'],
    queryFn: async () => {
      return await projectApi.getProjectPortfolio()
    },
    enabled: isExecOrAdmin && currentView === 'portfolio'
  })

  const createMutation = useCreateProject()
  const updateMutation = useUpdateProject(editingProject?.id || 0)

  // Extracted lists
  const allProjects = React.useMemo(() => projectPage?.list || [], [projectPage])

  // Filter projects client-side to keep the tabs snappy
  const displayedProjects = React.useMemo(() => {
    if (activeFilter === 'active') {
      return allProjects.filter((p) => p.status === ProjectStatus.ACTIVE)
    }
    if (activeFilter === 'completed') {
      return allProjects.filter((p) => p.status === ProjectStatus.COMPLETED)
    }
    return allProjects
  }, [allProjects, activeFilter])

  // Metrics
  const metrics = React.useMemo(() => calculateMetrics(allProjects), [allProjects])

  // Find risk project (highest progress but not completed)
  const riskProject = React.useMemo(() => {
    const active = allProjects.filter(
      (p) => p.status === ProjectStatus.ACTIVE && (p.progress || 0) > 80
    )
    if (active.length === 0) return null
    return active.reduce((max, p) => ((p.progress || 0) > (max.progress || 0) ? p : max), active[0])
  }, [allProjects])

  const handleCreateProject = () => {
    setEditingProject(null)
    setFormOpen(true)
  }

  const handleProjectClick = (project: Project) => {
    navigate(`/projects/${project.id}`)
  }

  const goToDetail = (id: number) => {
    navigate(`/projects/${id}`)
  }

  const handleFormSuccess = () => {

    // Queries automatically refetched by mutations
  }

  const handleInsightAction = (insight: AIInsight) => {
    if (insight.projectName) {
      const project = allProjects.find((p) => p.name.includes(insight.projectName))
      if (project) {
        handleProjectClick(project)
      }
    }
  }

  const portfolioGroups = portfolioData?.groups || []

  return (
    <div className="flex-1 flex flex-col gap-1">
      {/* Telemetry Dashboard Metrics Banner */}
      <TelemetryStrip
        label="PROJECT_OVERVIEW · 项目总览"
        live={true}
        actions={
          <div className="flex items-center gap-3.5">
            {/* View Switcher for Admins/Execs */}
            {isExecOrAdmin && (
              <div className="flex bg-zinc-950/60 p-0.5 rounded-lg border border-zinc-850">
                <button
                  onClick={() => setCurrentView('portfolio')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-mono transition-all cursor-pointer ${
                    currentView === 'portfolio'
                      ? 'bg-zinc-900 border border-zinc-800 text-indigo-400 font-semibold'
                      : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  <Kanban size={13} />
                  PORTFOLIO
                </button>
                <button
                  onClick={() => setCurrentView('list')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-mono transition-all cursor-pointer ${
                    currentView === 'list'
                      ? 'bg-zinc-900 border border-zinc-800 text-indigo-400 font-semibold'
                      : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  <LayoutGrid size={13} />
                  LIST
                </button>
              </div>
            )}

            {/* List Mode Filters */}
            {currentView === 'list' && (
              <div className="flex bg-zinc-950/60 p-0.5 rounded-lg border border-zinc-850">
                {(['all', 'active', 'completed'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={`px-3 py-1 rounded-md text-xs font-mono transition-all cursor-pointer uppercase ${
                      activeFilter === filter
                        ? 'bg-zinc-900 border border-zinc-800 text-indigo-400 font-semibold'
                        : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                    }`}
                  >
                    {filter === 'all' ? '全部' : filter === 'active' ? '进行中' : '已完成'}
                  </button>
                ))}
              </div>
            )}

            {currentView === 'list' && (
              <Can permission="project:create">
                <Button
                  onClick={handleCreateProject}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white gap-1.5 text-xs py-1.5 h-8 cursor-pointer"
                >
                  <Plus size={14} />
                  新建项目
                </Button>
              </Can>
            )}
          </div>
        }
      >
        <TelemetryNode label="ACTIVE_PROJECTS" value={metrics.activeProjects} subText="+3 TREND" colorClass="text-indigo-400" />
        <TelemetryNode label="HEALTHY" value={metrics.healthyCount} subText={`${metrics.healthyRatio}% RATIO`} colorClass="text-green-400" />
        <TelemetryNode label="AT_RISK" value={metrics.atRiskCount} subText="-1 TREND" colorClass="text-pink-400" />
        <TelemetryNode label="WEEK_DELIVERY" value={metrics.weekDelivery} subText="MILESTONES" colorClass="text-sky-400" />
      </TelemetryStrip>

      {/* Main Content Areas */}
      {isListLoading || (currentView === 'portfolio' && isPortfolioLoading) ? (
        <div className="flex-1 flex flex-col items-center justify-center py-24">
          <div className="w-10 h-10 border-4 border-indigo-500/25 border-t-indigo-500 rounded-full animate-spin" />
          <p className="text-zinc-500 font-mono text-xs mt-4">数据加密传输中...</p>
        </div>
      ) : currentView === 'portfolio' ? (
        <ExecPortfolioView
          portfolioGroups={portfolioGroups}
          onClickProject={goToDetail}
        />
      ) : allProjects.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-20 border border-dashed border-zinc-850 rounded-xl bg-zinc-900/10">
          <p className="text-zinc-500 text-sm font-mono mb-4">当前组织暂无任何项目</p>
          <Can permission="project:create">
          <Button
            onClick={handleCreateProject}
            className="bg-indigo-600 hover:bg-indigo-500 text-white gap-1.5 text-xs"
          >
            <Plus size={14} />
            创建第一个项目
          </Button>
          </Can>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Grid: Bento Cards Grid */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            <h2 className="text-xs font-mono font-semibold tracking-widest text-zinc-400 select-none uppercase">
              项目健康度矩阵 PROJECT_HEALTH_MATRIX
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {displayedProjects.map((project) => (
                <ProjectBentoCard
                  key={project.id}
                  project={project}
                  onClick={handleProjectClick}
                  colSpan={6}
                />
              ))}
            </div>

            {/* Top Risk Alert */}
            {riskProject && (
              <RiskAlertCard riskProject={riskProject} />
            )}

            {/* Pagination Controls */}
            {projectPage && projectPage.total > pageSize && (
              <div className="flex justify-between items-center py-4 border-t border-zinc-900 text-xs text-zinc-500 font-mono">
                <span>共 {projectPage.total} 条数据</span>
                <div className="flex gap-2">
                  <Button
                    disabled={page === 1}
                    onClick={() => setPage(p => p - 1)}
                    variant="outline"
                    className="border-zinc-850 text-zinc-400 disabled:opacity-40 py-1 px-3 h-8 text-xs cursor-pointer"
                  >
                    上一页
                  </Button>
                  <Button
                    disabled={page * pageSize >= projectPage.total}
                    onClick={() => setPage(p => p + 1)}
                    variant="outline"
                    className="border-zinc-850 text-zinc-400 disabled:opacity-40 py-1 px-3 h-8 text-xs cursor-pointer"
                  >
                    下一页
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel: AI Insights & Activity Timeline */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <AIInsightPanel
              insights={mockAIInsights}
              onAction={handleInsightAction}
            />

            <ActivityTimeline
              events={mockTimelineEvents}
            />
          </div>
        </div>
      )}

      {/* Project Form Modal */}
      <ProjectFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        project={editingProject}
        onSuccess={handleFormSuccess}
        onCreate={async (data) => {
          await createMutation.mutateAsync(data)
        }}
        onUpdate={async (id, data) => {
          await updateMutation.mutateAsync(data)
        }}
      />
    </div>
  )
}
export default ProjectList
