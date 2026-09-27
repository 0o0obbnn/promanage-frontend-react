import { useAuthStore } from "@/stores/useAuthStore"
import React, { useState } from 'react'
import type { ChangeApproval, ChangeStatus } from '@/types/change'
import { useTranslation } from 'react-i18next'
import { CheckSquare, User, CheckCircle2, XCircle, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/common/Can'
import { format } from 'date-fns'

interface ApprovalPanelProps {
  changeId: number
  status: ChangeStatus
  approvals: ChangeApproval[]
  onApprove: (comment?: string) => Promise<unknown>
  onReject: (comment?: string) => Promise<unknown>
  isPending: boolean
}

export const ApprovalPanel: React.FC<ApprovalPanelProps> = ({
  status,
  approvals,
  onApprove,
  onReject,
  isPending,
}) => {
  const { t } = useTranslation()
    const [comment, setComment] = useState('')

  // Only allow approvals if change is in SUBMITTED or UNDER_REVIEW status
  const isApprovable = status === 'SUBMITTED' || status === 'UNDER_REVIEW'
  
  // Roles allowed to approve: PROJECT_MANAGER, EXECUTIVE, SUPER_ADMIN
  const { hasPermission } = useAuthStore();
  const canApprove = hasPermission('change:approve');

  const handleApprove = async () => {
    await onApprove(comment)
    setComment('')
  };

  const handleReject = async () => {
    await onReject(comment)
    setComment('')
  };

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return ''
    try {
      return format(new Date(dateStr), 'yyyy-MM-dd HH:mm')
    } catch {
      return dateStr
    }
  }

  return (
    <div
      className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 space-y-6"
      style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
    >
      <div>
        <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2 mb-4">
          <CheckSquare size={16} className="text-indigo-400" />
          {t('views.change.approvalHistory')}
        </h3>

        {approvals.length === 0 ? (
          <div className="text-xs text-zinc-400 text-center py-6 bg-zinc-950/10 border border-dashed border-zinc-800 rounded-lg">
            {t('views.change.noApprovals')}
          </div>
        ) : (
          <div className="space-y-4">
            {approvals.map((approval) => (
              <div
                key={approval.id}
                className="flex items-start gap-3 bg-zinc-950/20 border border-zinc-850 p-4 rounded-lg"
              >
                <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center shrink-0 text-zinc-400">
                  {approval.approverAvatar ? (
                    <img
                      src={approval.approverAvatar}
                      alt={approval.approverName}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <User size={14} />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 mb-1">
                    <span className="text-xs font-semibold text-zinc-200">{approval.approverName}</span>
                    <span className="text-[10px] text-zinc-400">{formatDateTime(approval.approvedAt || approval.createdAt)}</span>
                  </div>
                  
                  <div className="flex items-center gap-1.5 mb-2">
                    {approval.status === 'APPROVED' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                        <CheckCircle2 size={12} />
                        {t('views.change.approved')}
                      </span>
                    ) : approval.status === 'REJECTED' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-400">
                        <XCircle size={12} />
                        {t('views.change.rejected')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-500">
                        <Clock size={12} />
                        {t('views.change.pendingApproval')}
                      </span>
                    )}
                  </div>
                  
                  {approval.comment && (
                    <div className="text-xs text-zinc-400 bg-zinc-950/40 p-2.5 rounded border border-zinc-900 leading-relaxed font-sans">
                      {approval.comment}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {isApprovable && canApprove && (
        <div className="border-t border-zinc-800/80 pt-5 space-y-4">
          <h4 className="text-xs font-semibold text-zinc-300">{t('views.change.writeApprovalOpinion')}</h4>
          <div className="space-y-3">
            <textarea
              id="approval-comment-input"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t('views.change.approvalCommentPlaceholder')}
              className="w-full min-h-[90px] text-sm text-zinc-200 bg-zinc-950/40 border border-zinc-800 focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/50 rounded-lg p-3 outline-none transition-all resize-none placeholder-zinc-600 font-sans"
            />
            <div className="flex items-center justify-end gap-3">
              <Can permission="change:approve" fallback={<span className="text-xs text-zinc-400">{t('views.change.noApprovalPermission')}</span>}>
                <Button
                  id="btn-reject-confirm"
                  variant="outline"
                  size="sm"
                  onClick={handleReject}
                  disabled={isPending}
                  className="bg-transparent border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
                >
                  {t('views.change.rejected')}
                </Button>
                <Button
                  id="btn-approve-confirm"
                  size="sm"
                  onClick={handleApprove}
                  disabled={isPending}
                  className="bg-emerald-600 border border-emerald-500 text-white hover:bg-emerald-550 transition-colors"
                >
                  {t('views.change.approved')}
                </Button>
              </Can>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
