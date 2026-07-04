import React, { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Calendar, User, Clock, AlertTriangle, ShieldCheck, PlayCircle, CheckCircle2, XSquare, Send, RotateCcw } from 'lucide-react'
import { useAuthStore } from '@/stores/useAuthStore'
import { useEffectiveRole } from '@/hooks/useEffectiveRole'
import { useChangeDetail, useApproveChange, useImplementChange, useCompleteChange, useCancelChange, useSubmitChange, useReopenChange } from '@/hooks/useChange'
import { ChangeStatusBadge } from './components/ChangeStatusBadge'
import { ImpactPanel } from './components/ImpactPanel'
import { ApprovalPanel } from './components/ApprovalPanel'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/common/Can'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { format } from 'date-fns'

interface ConfirmState {
  open: boolean
  message: string
  action: () => void
  variant?: 'danger' | 'default'
}

export const ProjectChangeDetail = () => {
  const { id } = useParams<{ id: string }>()
  const changeId = Number(id)
  const effectiveRole = useEffectiveRole()
  const { userInfo } = useAuthStore()

  // Queries
  const { data: change, isLoading, error } = useChangeDetail(changeId)

  // Mutations
  const approveMutation = useApproveChange(changeId)
  const implementMutation = useImplementChange(changeId)
  const completeMutation = useCompleteChange(changeId)
  const cancelMutation = useCancelChange(changeId)
  const submitMutation = useSubmitChange(changeId)
  const reopenMutation = useReopenChange(changeId)

  // Permissions & Role Checks
  const isOwner = change?.requesterId === userInfo?.id
  const isPmOrAdmin = effectiveRole && ['PROJECT_MANAGER', 'EXECUTIVE', 'SUPER_ADMIN'].includes(effectiveRole)
  const canOperate = isOwner || isPmOrAdmin

  const [confirmState, setConfirmState] = useState<ConfirmState>({ open: false, message: '', action: () => {} })

  const handleApprove = async (comment?: string) => {
    await approveMutation.mutateAsync({ status: 'APPROVED', comment })
  }

  const handleReject = async (comment?: string) => {
    await approveMutation.mutateAsync({ status: 'REJECTED', comment })
  }

  const handleImplement = async () => {
    await implementMutation.mutateAsync()
  }

  const handleComplete = async () => {
    await completeMutation.mutateAsync()
  }

  const handleCancel = () => {
    setConfirmState({
      open: true,
      message: '确认要取消此变更申请吗？',
      action: () => { void cancelMutation.mutateAsync() },
      variant: 'danger',
    })
  }

  const handleSubmit = async () => {
    await submitMutation.mutateAsync()
  }

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return '-'
    try {
      return format(new Date(dateStr), 'yyyy-MM-dd HH:mm:ss')
    } catch {
      return dateStr
    }
  }

  const getPriorityBadgeClass = (priority: string) => {
    switch (priority) {
      case 'LOW': return 'bg-zinc-800 border-zinc-700 text-zinc-400'
      case 'MEDIUM': return 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
      case 'HIGH': return 'bg-amber-500/10 border-amber-500/20 text-amber-400'
      case 'CRITICAL': return 'bg-pink-500/10 border-pink-500/20 text-pink-400'
      default: return 'bg-zinc-850 text-zinc-300'
    }
  }

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case 'LOW': return '低'
      case 'MEDIUM': return '中'
      case 'HIGH': return '高'
      case 'CRITICAL': return '紧急'
      default: return priority
    }
  }

  const getChangeTypeLabel = (type: string) => {
    switch (type) {
      case 'FEATURE': return '新特性'
      case 'BUGFIX': return '缺陷修复'
      case 'OPTIMIZATION': return '性能优化'
      case 'REFACTOR': return '代码重构'
      case 'CONFIG': return '配置变更'
      default: return '其他'
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-40">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-550" />
      </div>
    )
  }

  if (error || !change) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-zinc-900/10 border border-zinc-800 rounded-xl max-w-lg mx-auto mt-10">
        <AlertTriangle size={40} className="text-red-500 mb-3" />
        <h3 className="text-sm font-semibold text-zinc-200 mb-1">加载变更详情失败</h3>
        <p className="text-xs text-zinc-400 mb-6">该变更记录可能不存在，或者您没有访问该变更的权限。</p>
        <Link to="/changes">
          <Button variant="outline" className="bg-zinc-850 border border-zinc-750 text-zinc-300">
            返回列表
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Back button & Title */}
      <div className="flex flex-col gap-2">
        <Link
          to="/changes"
          className="inline-flex items-center gap-1 text-xs text-zinc-450 hover:text-zinc-300 transition-colors w-fit"
        >
          <ArrowLeft size={12} />
          返回变更列表
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-zinc-100">{change.title}</h1>
            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
              <span className="text-[10px] font-mono text-zinc-400">ID: #{change.id}</span>
              <span className="text-[10px] text-zinc-400">•</span>
              <span className="text-xs text-zinc-400 font-semibold">{change.projectName}</span>
              <span className="text-[10px] text-zinc-400">•</span>
              <div className="flex items-center gap-1.5">
                <div className="w-4.5 h-4.5 rounded-full bg-zinc-850 border border-zinc-750 flex items-center justify-center text-[8px] text-zinc-400 font-bold overflow-hidden">
                  {change.requesterAvatar ? (
                    <img src={change.requesterAvatar} alt={change.requesterName} className="w-full h-full object-cover" />
                  ) : (
                    <User size={8} />
                  )}
                </div>
                <span className="text-xs text-zinc-400">{change.requesterName}</span>
              </div>
            </div>
          </div>
          <ChangeStatusBadge status={change.status} className="text-sm px-3 py-1" />
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Form Details, Impact and Approvals */}
        <div className="lg:col-span-8 space-y-6">
          {/* Main Info */}
          <div
            className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 space-y-4"
            style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
          >
            <div>
              <h3 className="text-xs font-semibold text-zinc-450 mb-1.5 uppercase tracking-wider">变更描述</h3>
              <div className="text-sm text-zinc-200 bg-zinc-950/25 border border-zinc-850 p-4 rounded-lg whitespace-pre-wrap leading-relaxed">
                {change.description || '无详细描述'}
              </div>
            </div>

            {change.reason && (
              <div>
                <h3 className="text-xs font-semibold text-zinc-450 mb-1.5 uppercase tracking-wider">变更原因</h3>
                <div className="text-sm text-zinc-300 bg-zinc-950/25 border border-zinc-850 p-4 rounded-lg whitespace-pre-wrap leading-relaxed">
                  {change.reason}
                </div>
              </div>
            )}
          </div>

          {/* Impact Panel */}
          <ImpactPanel impact={change.impact} />

          {/* Approvals Panel */}
          <ApprovalPanel
            changeId={change.id}
            status={change.status}
            approvals={change.approvals}
            onApprove={handleApprove}
            onReject={handleReject}
            isPending={approveMutation.isPending}
          />
        </div>

        {/* Right Side: Meta Info & Actions */}
        <div className="lg:col-span-4 space-y-6">
          {/* Metadata Card */}
          <div
            className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 space-y-4"
            style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
          >
            <h3 className="text-sm font-semibold text-zinc-200 border-b border-zinc-800 pb-3">基础信息</h3>

            <div className="space-y-3.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">优先级</span>
                <span className={`px-2 py-0.5 rounded border font-medium ${getPriorityBadgeClass(change.priority)}`}>
                  {getPriorityLabel(change.priority)}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-zinc-400">类型</span>
                <span className="text-zinc-200 font-medium">{getChangeTypeLabel(change.type)}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-zinc-400">预估工时</span>
                <span className="text-zinc-200 font-semibold font-mono">
                  {change.estimatedEffortHours ? `${change.estimatedEffortHours} 小时` : '未估算'}
                </span>
              </div>

              {change.actualEffortHours !== undefined && (
                <div className="flex justify-between items-center">
                  <span className="text-zinc-400">实际工时</span>
                  <span className="text-zinc-200 font-semibold font-mono">{change.actualEffortHours} 小时</span>
                </div>
              )}

              <div className="flex justify-between items-center">
                <span className="text-zinc-400 flex items-center gap-1"><Clock size={12} /> 创建时间</span>
                <span className="text-zinc-300 font-mono">{formatDateTime(change.createdAt)}</span>
              </div>

              {change.completedAt && (
                <div className="flex justify-between items-center">
                  <span className="text-zinc-400 flex items-center gap-1"><Calendar size={12} /> 完成时间</span>
                  <span className="text-zinc-300 font-mono">{formatDateTime(change.completedAt)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Action Card */}
          {canOperate && (
            <div
              className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 space-y-4"
              style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
            >
              <h3 className="text-sm font-semibold text-zinc-200 border-b border-zinc-800 pb-3 flex items-center gap-2">
                <ShieldCheck size={15} className="text-indigo-400" />
                实施操作
              </h3>

              <div className="space-y-3 pt-1">
                {/* Submit for Review (For DRAFT status) */}
                {change.status === 'DRAFT' && (
                  <Can permission="change:update" fallback={null}>
                    <Button
                      id="btn-submit-change"
                      onClick={handleSubmit}
                      disabled={submitMutation.isPending}
                      className="w-full bg-indigo-600 border border-indigo-500 text-white hover:bg-indigo-550 flex items-center justify-center gap-1.5 text-xs py-2"
                    >
                      <Send size={14} />
                      {submitMutation.isPending ? '正在提交...' : '提交审核'}
                    </Button>
                  </Can>
                )}

                {/* Cancel Request (For Draft/Submitted/Under Review) */}
                {['DRAFT', 'SUBMITTED', 'UNDER_REVIEW'].includes(change.status) && (
                  <Can permission="change:update" fallback={null}>
                    <Button
                      id="btn-cancel-change"
                      variant="outline"
                      onClick={handleCancel}
                      disabled={cancelMutation.isPending}
                      className="w-full bg-transparent border-red-500/20 text-red-400 hover:bg-red-500/10 hover:text-red-300 text-xs py-2"
                    >
                      {cancelMutation.isPending ? '正在取消...' : '取消变更申请'}
                    </Button>
                  </Can>
                )}

                {/* Start Implementing (For APPROVED status) */}
                {change.status === 'APPROVED' && (
                  <Can permission="change:approve" fallback={null}>
                    <Button
                      id="btn-start-implement"
                      onClick={handleImplement}
                      disabled={implementMutation.isPending}
                      className="w-full bg-indigo-600 border border-indigo-500 text-white hover:bg-indigo-550 flex items-center justify-center gap-1.5 text-xs py-2"
                    >
                      <PlayCircle size={14} />
                      {implementMutation.isPending ? '启动中...' : '开始实施'}
                    </Button>
                  </Can>
                )}

                {/* Complete Implementation (For IMPLEMENTING status) */}
                {change.status === 'IMPLEMENTING' && (
                  <Can permission="change:approve" fallback={null}>
                    <Button
                      id="btn-complete-implement"
                      onClick={handleComplete}
                      disabled={completeMutation.isPending}
                      className="w-full bg-emerald-600 border border-emerald-500 text-white hover:bg-emerald-550 flex items-center justify-center gap-1.5 text-xs py-2"
                    >
                      <CheckCircle2 size={14} />
                      {completeMutation.isPending ? '正在完成...' : '确认完成'}
                    </Button>
                  </Can>
                )}

                {/* Reopen (For REJECTED status — REJECTED→DRAFT) */}
                {change.status === 'REJECTED' && (
                  <Can permission="change:update" fallback={null}>
                    <Button
                      id="btn-reopen-change"
                      variant="outline"
                      onClick={() => {
                        setConfirmState({
                          open: true,
                          message: '确定要将此被驳回的变更退回草稿状态吗？退回后可修改后重新提交。',
                          action: () => { reopenMutation.mutate() },
                        })
                      }}
                      disabled={reopenMutation.isPending}
                      className="w-full bg-transparent border-amber-500/20 text-amber-400 hover:bg-amber-500/10 hover:text-amber-300 text-xs py-2"
                    >
                  <RotateCcw size={14} />
                      {reopenMutation.isPending ? '正在退回...' : '退回草稿'}
                    </Button>
                  </Can>
                )}

                {/* Default text if no operations available */}
                {!['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'IMPLEMENTING', 'REJECTED'].includes(change.status) && (
                  <div className="text-xs text-zinc-550 text-center py-3 flex items-center justify-center gap-1">
                    <XSquare size={13} />
                    此状态下不可进行实施操作
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={confirmState.open}
        message={confirmState.message}
        variant={confirmState.variant}
        onConfirm={() => { confirmState.action(); setConfirmState((s) => ({ ...s, open: false })) }}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  )
}

export default ProjectChangeDetail
