/**
 * 统一分页控件（治理版 M3-03 / P1-12）。
 *
 * 各列表页统一消费 PageResult { list, page, pageSize, total, totalPages }，
 * 渲染统一上一页/下一页 + 总数。消除各页内联重复的分页 JSX。
 *
 * 当 total <= pageSize 时自动隐藏（单页无需分页）。
 */
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface PaginationProps {
  total: number
  page: number
  pageSize: number
  totalPages?: number
  onPrev: () => void
  onNext: () => void
  hasPrev?: boolean
  hasNext?: boolean
  /** 自定义隐藏阈值：默认 total <= pageSize 隐藏 */
  hideOnSinglePage?: boolean
}

export function Pagination({
  total,
  page,
  pageSize,
  totalPages,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  hideOnSinglePage = true,
}: PaginationProps) {
  if (hideOnSinglePage && total <= pageSize) return null

  const computedHasPrev = hasPrev ?? page > 1
  const computedHasNext = hasNext ?? (totalPages ? page < totalPages : page * pageSize < total)

  return (
    <div className="flex justify-between items-center py-4 border-t border-zinc-900 text-xs text-zinc-400 font-mono">
      <span>共 {total} 条数据</span>
      <div className="flex gap-2">
        <Button
          disabled={!computedHasPrev}
          onClick={onPrev}
          variant="outline"
          className="border-zinc-850 text-zinc-400 disabled:opacity-40 py-1 px-3 h-8 text-xs cursor-pointer"
        >
          <ChevronLeft size={12} className="inline mr-0.5" />
          上一页
        </Button>
        <Button
          disabled={!computedHasNext}
          onClick={onNext}
          variant="outline"
          className="border-zinc-850 text-zinc-400 disabled:opacity-40 py-1 px-3 h-8 text-xs cursor-pointer"
        >
          下一页
          <ChevronRight size={12} className="inline ml-0.5" />
        </Button>
      </div>
    </div>
  )
}
