import React from 'react'
import type { DocumentStatus } from '@/types/document'
import { DOCUMENT_STATUS_LABEL } from './documentStatus'
import { useTranslation } from 'react-i18next'

interface DocumentStatusBadgeProps {
  status: DocumentStatus
  className?: string
}

const STATUS_COLOR: Record<DocumentStatus, string> = {
  DRAFT: 'bg-zinc-800/60 border-zinc-700 text-zinc-400',
  UNDER_REVIEW: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
  APPROVED: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400',
  PUBLISHED: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-450',
  ARCHIVED: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
  DEPRECATED: 'bg-red-500/10 border-red-500/20 text-red-400',
}

export const DocumentStatusBadge: React.FC<DocumentStatusBadgeProps> = ({ status, className = '' }) => {
  const { t } = useTranslation()
  const label = DOCUMENT_STATUS_LABEL[status] || status
  const colorClass = STATUS_COLOR[status] || 'bg-zinc-800 border-zinc-700 text-zinc-300'

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${colorClass} ${className}`}
      aria-label={t('views.document.common.statusColon', { label })}
    >
      {label}
    </span>
  )
}
