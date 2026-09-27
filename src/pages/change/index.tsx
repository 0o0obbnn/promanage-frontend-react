import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Plus, Search, User, GitPullRequest, ArrowUpRight } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useChangeList, useChangeStatistics } from '@/hooks/useChange'
import { useProjects } from '@/hooks/useProject'
import { ChangeStatusBadge } from './components/ChangeStatusBadge'
import { ChangeFormModal } from './components/ChangeFormModal'
import { Can } from '@/components/common/Can'
import type { ChangeStatus, ChangePriority } from '@/types/change'
import { format } from 'date-fns'

export const ProjectChangeList = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()

  // Filter states
  const [selectedStatus, setSelectedStatus] = useState<ChangeStatus | 'ALL'>('ALL')
  const [selectedProjectId, setSelectedProjectId] = useState<number | 'ALL'>('ALL')
  const [searchKeyword, setSearchKeyword] = useState('')
  const [formOpen, setFormOpen] = useState(false)

  // API Queries
  const queryParams = {
    status: selectedStatus === 'ALL' ? undefined : selectedStatus,
    projectId: selectedProjectId === 'ALL' ? undefined : selectedProjectId,
    keyword: searchKeyword.trim() || undefined,
  }

  const { data: changePage, isLoading: isListLoading } = useChangeList(queryParams)
  const { data: statistics } = useChangeStatistics()
  const { data: projectsData } = useProjects()
  const projects = projectsData?.list || []

  const handleCardClick = (id: number) => {
    navigate(`/changes/${id}`)
  }

  const formatDateTime = (dateStr: string) => {
    if (!dateStr) return '-'
    try {
      return format(new Date(dateStr), 'yyyy-MM-dd HH:mm')
    } catch {
      return dateStr
    }
  }

  const getPriorityBorderClass = (priority: ChangePriority) => {
    switch (priority) {
      case 'LOW':
        return 'border-l-4 border-l-zinc-500'
      case 'MEDIUM':
        return 'border-l-4 border-l-indigo-500'
      case 'HIGH':
        return 'border-l-4 border-l-amber-500'
      case 'CRITICAL':
        return 'border-l-4 border-l-pink-500'
    }
  }

  const getPriorityLabel = (priority: ChangePriority) => {
    switch (priority) {
      case 'LOW': return t('views.change.priorityLow')
      case 'MEDIUM': return t('views.change.priorityMedium')
      case 'HIGH': return t('views.change.priorityHigh')
      case 'CRITICAL': return t('views.change.priorityCritical')
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100 flex items-center gap-2.5">
            <GitPullRequest size={24} className="text-indigo-400" />
            {t('views.change.title')}
          </h1>
          <p className="text-xs text-zinc-450 mt-1">{t('views.change.subtitle')}</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div
          onClick={() => setSelectedStatus('ALL')}
          className="bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-4 flex flex-col justify-between cursor-pointer transition-colors hover:border-indigo-500/40 hover:bg-zinc-900/70" style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.03)' }}
        >
          <span className="text-xs font-semibold text-zinc-400">{t('views.change.totalApplications')}</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold font-mono tracking-tight text-zinc-100">{statistics?.total ?? 0}</span>
            <span className="text-[10px] text-zinc-400">{t('views.change.totalUnit')}</span>
          </div>
        </div>

        <div
          onClick={() => setSelectedStatus('SUBMITTED')}
          className="bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-4 flex flex-col justify-between cursor-pointer transition-colors hover:border-indigo-500/40 hover:bg-zinc-900/70" style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.03)' }}
        >
          <span className="text-xs font-semibold text-zinc-400">{t('views.change.reviewPending')}</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold font-mono tracking-tight text-indigo-400">{(statistics?.submitted ?? 0) + (statistics?.underReview ?? 0)}</span>
            <span className="text-[10px] text-zinc-400">{t('views.change.reviewPendingUnit')}</span>
          </div>
        </div>

        <div
          onClick={() => setSelectedStatus('IMPLEMENTING')}
          className="bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-4 flex flex-col justify-between cursor-pointer transition-colors hover:border-indigo-500/40 hover:bg-zinc-900/70" style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.03)' }}
        >
          <span className="text-xs font-semibold text-zinc-400">{t('views.change.implementing')}</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold font-mono tracking-tight text-cyan-400">{statistics?.implementing ?? 0}</span>
            <span className="text-[10px] text-zinc-400">{t('views.change.implementing')}</span>
          </div>
        </div>

        <div
          onClick={() => setSelectedStatus('IMPLEMENTED')}
          className="bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-4 flex flex-col justify-between cursor-pointer transition-colors hover:border-indigo-500/40 hover:bg-zinc-900/70" style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.03)' }}
        >
          <span className="text-xs font-semibold text-zinc-400">{t('views.change.closedLoop')}</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold font-mono tracking-tight text-emerald-400">{statistics?.implemented ?? 0}</span>
            <span className="text-[10px] text-zinc-400">{t('views.change.implementedUnit')}</span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-zinc-900/20 border border-zinc-850 p-4 rounded-xl">
        <div className="flex flex-wrap items-center gap-4 flex-1">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder={t('views.change.searchPlaceholder')}
              className="pl-9 bg-zinc-900 border-zinc-850 focus-visible:ring-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400">{t('views.change.statusLabel')}</span>
            <select
              value={selectedStatus}
              onChange={(e) => {
                const val = e.target.value
                if (val === 'ALL' || val === 'DRAFT' || val === 'SUBMITTED' || val === 'UNDER_REVIEW' || val === 'APPROVED' || val === 'IMPLEMENTING' || val === 'IMPLEMENTED' || val === 'REJECTED' || val === 'CLOSED' || val === 'CANCELLED') {
                  setSelectedStatus(val)
                }
              }}
              className="rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="ALL">{t('views.change.statusAll')}</option>
              <option value="DRAFT">{t('views.change.statusDraft')}</option>
              <option value="SUBMITTED">{t('views.change.statusSubmitted')}</option>
              <option value="UNDER_REVIEW">{t('views.change.statusUnderReview')}</option>
              <option value="APPROVED">{t('views.change.statusApproved')}</option>
              <option value="IMPLEMENTING">{t('views.change.statusImplementing')}</option>
              <option value="IMPLEMENTED">{t('views.change.statusImplemented')}</option>
              <option value="REJECTED">{t('views.change.statusRejected')}</option>
              <option value="CLOSED">{t('views.change.statusClosed')}</option>
              <option value="CANCELLED">{t('views.change.statusCancelled')}</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400">{t('views.change.projectLabel')}</span>
            <select
              value={selectedProjectId}
              onChange={(e) => {
                const val = e.target.value
                setSelectedProjectId(val === 'ALL' ? 'ALL' : Number(val))
              }}
              className="rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="ALL">{t('views.change.projectAll')}</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>

        <Can permission="change:create" fallback={null}>
          <Button
            id="btn-new-change"
            onClick={() => setFormOpen(true)}
            className="bg-indigo-650 hover:bg-indigo-700 text-white gap-1.5 shrink-0"
          >
            <Plus size={16} />
            {t('views.change.createChange')}
          </Button>
        </Can>
      </div>

      {/* Content Area */}
      {isListLoading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-550" />
        </div>
      ) : !changePage || changePage.list.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-zinc-900/10 border border-dashed border-zinc-800 rounded-xl">
          <GitPullRequest size={48} className="text-zinc-650 mb-4 animate-pulse" />
          <h3 className="text-sm font-semibold text-zinc-350 mb-1">{t('views.change.emptyTitle')}</h3>
          <p className="text-xs text-zinc-400 mb-6 max-w-sm text-center leading-relaxed">
            {t('views.change.emptyDesc')}
          </p>
          <Can permission="change:create" fallback={null}>
            <Button
              onClick={() => setFormOpen(true)}
              className="bg-zinc-850 border border-zinc-750 text-zinc-350 hover:bg-zinc-800 transition-colors"
            >
              {t('views.change.createNow')}
            </Button>
          </Can>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {changePage.list.map((change) => {
            const priorityBorder = getPriorityBorderClass(change.priority)
            return (
              <div
                key={change.id}
                onClick={() => handleCardClick(change.id)}
                className={`group relative flex flex-col justify-between p-5 bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 hover:border-zinc-700/80 rounded-xl cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/30 overflow-hidden ${priorityBorder}`}
                style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
              >
                {/* Visual hover effect link */}
                <span className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-1 group-hover:translate-y-0 text-indigo-400">
                  <ArrowUpRight size={14} />
                </span>

                <div>
                  <div className="flex justify-between items-start gap-3 mb-3">
                    <div className="flex flex-col gap-1">
                      <span className="text-[9px] font-semibold tracking-wider font-mono text-zinc-400 select-none uppercase">
                        {getPriorityLabel(change.priority)}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded border bg-zinc-800/40 border-zinc-700 text-zinc-400 uppercase tracking-wider w-fit select-none">
                        {change.type === 'BUGFIX' ? t('views.change.typeBugfix') :
                         change.type === 'FEATURE' ? t('views.change.typeFeature') :
                         change.type === 'OPTIMIZATION' ? t('views.change.typeOptimization') :
                         change.type === 'REFACTOR' ? t('views.change.typeRefactor') :
                         change.type === 'CONFIG' ? t('views.change.typeConfig') : t('views.change.typeOther')}
                      </span>
                    </div>
                    <ChangeStatusBadge status={change.status} className="shrink-0" />
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors line-clamp-1 mb-2">
                    {change.title}
                  </h3>
                  <p className="text-xs text-zinc-450 line-clamp-2 leading-relaxed mb-4 min-h-[32px] font-sans">
                    {change.description || t('views.change.noDescription')}
                  </p>
                </div>

                <div className="pt-3.5 border-t border-zinc-800/80 flex items-center justify-between">
                  <div className="min-w-0 pr-2">
                    <p className="text-[10px] text-zinc-400 font-semibold truncate mb-0.5">{change.projectName}</p>
                    <p className="text-[9px] text-zinc-550 font-mono">{formatDateTime(change.createdAt)}</p>
                  </div>
                  
                  <div className="flex items-center gap-1.5 shrink-0 ml-2">
                    <div className="w-5 h-5 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[10px] text-zinc-400 font-bold overflow-hidden shrink-0">
                      {change.requesterAvatar ? (
                        <img src={change.requesterAvatar} alt={change.requesterName} className="w-full h-full object-cover" />
                      ) : (
                        <User size={10} />
                      )}
                    </div>
                    <span className="text-[10px] text-zinc-450 truncate max-w-[80px]">{change.requesterName}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Change Form Modal */}
      <ChangeFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
      />
    </div>
  )
}

export default ProjectChangeList
