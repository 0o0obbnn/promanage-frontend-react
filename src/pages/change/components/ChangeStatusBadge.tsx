import React from 'react'
import type { ChangeStatus } from '@/types/change'

interface ChangeStatusBadgeProps {
  status: ChangeStatus
  className?: string
}

const STATUS_LABEL: Record<ChangeStatus, string> = {
  DRAFT: '草稿',
  SUBMITTED: '已提交',
  UNDER_REVIEW: '评审中',
  APPROVED: '已批准',
  IMPLEMENTING: '实施中',
  IMPLEMENTED: '已实施',
  REJECTED: '已驳回',
  CLOSED: '已关闭',
  CANCELLED: '已取消',
}

const STATUS_COLOR: Record<ChangeStatus, string> = {
  DRAFT: 'bg-zinc-800/60 border-zinc-700 text-zinc-450',
  SUBMITTED: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400',
  UNDER_REVIEW: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
  APPROVED: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  IMPLEMENTING: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400',
  IMPLEMENTED: 'bg-green-500/10 border-green-500/20 text-green-400',
  REJECTED: 'bg-red-500/10 border-red-500/20 text-red-400',
  CLOSED: 'bg-zinc-700/30 border-zinc-750 text-zinc-500',
  CANCELLED: 'bg-zinc-800/40 border-zinc-850 text-zinc-400',
}

export const ChangeStatusBadge: React.FC<ChangeStatusBadgeProps> = ({ status, className = '' }) => {
  const label = STATUS_LABEL[status] || status
  const colorClass = STATUS_COLOR[status] || 'bg-zinc-800 border-zinc-700 text-zinc-300'
  
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${colorClass} ${className}`}
      aria-label={`状态: ${label}`}
    >
      {label}
    </span>
  )
}
