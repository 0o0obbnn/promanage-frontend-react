import React from 'react'
import { useTranslation } from 'react-i18next'
import type { ChangeStatus } from '@/types/change'

interface ChangeStatusBadgeProps {
  status: ChangeStatus
  className?: string
}

const STATUS_COLOR: Record<ChangeStatus, string> = {
  DRAFT: 'bg-zinc-800/60 border-zinc-700 text-zinc-450',
  SUBMITTED: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400',
  UNDER_REVIEW: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
  APPROVED: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  IMPLEMENTING: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400',
  IMPLEMENTED: 'bg-green-500/10 border-green-500/20 text-green-400',
  REJECTED: 'bg-red-500/10 border-red-500/20 text-red-400',
  CLOSED: 'bg-zinc-700/30 border-zinc-750 text-zinc-400',
  CANCELLED: 'bg-zinc-800/40 border-zinc-850 text-zinc-400',
}

const STATUS_LABEL_KEY: Record<ChangeStatus, string> = {
  DRAFT: 'views.change.statusDraft',
  SUBMITTED: 'views.change.statusSubmitted',
  UNDER_REVIEW: 'views.change.statusUnderReview',
  APPROVED: 'views.change.statusApproved',
  IMPLEMENTING: 'views.change.statusImplementing',
  IMPLEMENTED: 'views.change.statusImplemented',
  REJECTED: 'views.change.statusRejected',
  CLOSED: 'views.change.statusClosed',
  CANCELLED: 'views.change.statusCancelled',
}

export const ChangeStatusBadge: React.FC<ChangeStatusBadgeProps> = ({ status, className = '' }) => {
  const { t } = useTranslation()
  const label = STATUS_LABEL_KEY[status] ? t(STATUS_LABEL_KEY[status]) : status
  const colorClass = STATUS_COLOR[status] || 'bg-zinc-800 border-zinc-700 text-zinc-300'

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${colorClass} ${className}`}
      aria-label={`${t('views.change.statusPrefix')}: ${label}`}
    >
      {label}
    </span>
  )
}
