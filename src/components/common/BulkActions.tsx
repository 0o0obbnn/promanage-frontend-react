import React from 'react'
import { X } from 'lucide-react'
import { cn } from '@/utils/cn'

export interface BulkAction {
  label: string
  onClick: () => void
  variant?: 'default' | 'danger'
  /** Hide the action (e.g. when permission is missing) without unmounting siblings. */
  hidden?: boolean
}

export interface BulkActionsProps {
  selectedCount: number
  actions: BulkAction[]
  onClearSelection: () => void
}

/**
 * 批量操作浮动工具栏。
 * 选中任意条目后在视口底部居中显示, 提供统一的批量操作入口。
 * 当 selectedCount === 0 时不渲染任何内容。
 */
export const BulkActions: React.FC<BulkActionsProps> = ({
  selectedCount,
  actions,
  onClearSelection,
}) => {
  if (selectedCount === 0) return null

  const visibleActions = actions.filter((a) => !a.hidden)

  return (
    <div
      className={cn(
        'fixed bottom-4 left-1/2 -translate-x-1/2 z-50',
        'flex items-center gap-3 bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2 shadow-xl',
        'animate-in fade-in slide-in-from-bottom-2 duration-200'
      )}
      role="toolbar"
      aria-label="批量操作"
    >
      <span className="text-sm text-zinc-200 font-medium">
        已选 <span className="text-indigo-300">{selectedCount}</span> 项
      </span>

      {visibleActions.length > 0 && <span className="h-4 w-px bg-zinc-700" />}

      {visibleActions.map((a) => (
        <button
          key={a.label}
          onClick={a.onClick}
          type="button"
          className={cn(
            'text-xs font-semibold px-2.5 py-1 rounded transition-colors cursor-pointer',
            a.variant === 'danger'
              ? 'text-rose-300 hover:text-rose-200 hover:bg-rose-950/40'
              : 'text-indigo-300 hover:text-indigo-200 hover:bg-indigo-950/40'
          )}
        >
          {a.label}
        </button>
      ))}

      <span className="h-4 w-px bg-zinc-700" />

      <button
        onClick={onClearSelection}
        type="button"
        className="text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
        aria-label="清除选择"
        title="清除选择"
      >
        <X size={14} />
      </button>
    </div>
  )
}

export default BulkActions
