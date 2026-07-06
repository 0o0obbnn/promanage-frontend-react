/**
 * 收件箱页（M3-07）。
 * 聚合分配任务/待审批/@提及，可处理（认领/归档/批量）。
 * 接真实 /api/v1/inbox。
 */
import { useState } from 'react'
import { useInboxItems, useBatchClaimInboxItems, useBatchArchiveInboxItems } from '@/hooks/useInbox'
import type { InboxItemType, InboxItemStatus } from '@/api/modules/inbox'
import { usePagination } from '@/lib/pagination'
import { Pagination } from '@/components/common/Pagination'
import { Can } from '@/components/common/Can'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

const TYPE_LABEL: Record<InboxItemType, string> = {
  TASK: '任务', APPROVAL: '审批', MENTION: '@提及', CHANGE: '变更', NOTIFICATION: '通知',
}
const STATUS_CLS: Record<InboxItemStatus, string> = {
  PENDING: 'bg-amber-500/10 text-amber-400',
  PROCESSING: 'bg-indigo-500/10 text-indigo-400',
  DONE: 'bg-emerald-500/10 text-emerald-400',
  ARCHIVED: 'bg-zinc-800 text-zinc-400',
}

export function InboxPage() {
  const { t } = useTranslation()
  const { page, pageSize, setPage } = usePagination(15)
  const [typeFilter, setTypeFilter] = useState<InboxItemType | ''>('')
  const [selected, setSelected] = useState<Set<number>>(new Set())

  const { data, isLoading } = useInboxItems({
    page, pageSize,
    type: typeFilter || undefined,
    assignee: 'me',
  })

  const claimMutation = useBatchClaimInboxItems()
  const archiveMutation = useBatchArchiveInboxItems()

  const batchAction = (mutation: { mutate: (ids: number[]) => void; isPending: boolean }, label: string) => {
    const ids = Array.from(selected)
    if (ids.length === 0) { toast.warning(t('toast.common.selectItemsFirst')); return }
    mutation.mutate(ids)
    toast.success(t('toast.common.batchActionResult', { label, count: ids.length }))
    setSelected(new Set())
  }

  const toggleSelect = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const list = data?.list ?? []

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">收件箱</h1>
          <p className="text-xs text-zinc-400 mt-0.5">分配给我的任务、待审批与 @提及</p>
        </div>
        <div className="flex items-center gap-2">
          {selected.size > 0 && (
            <>
              <span className="text-xs text-zinc-400">已选 {selected.size} 项</span>
              <Can permission="notification:update">
                <button onClick={() => batchAction(claimMutation, '已认领')} disabled={claimMutation.isPending} className="px-2.5 py-1 rounded border border-zinc-800 hover:border-indigo-500/40 hover:text-indigo-400 text-zinc-400 text-xs transition-colors">认领</button>
              </Can>
              <Can permission="notification:update">
                <button onClick={() => batchAction(archiveMutation, '已归档')} disabled={archiveMutation.isPending} className="px-2.5 py-1 rounded border border-zinc-800 hover:border-zinc-700 text-zinc-400 text-xs transition-colors">归档</button>
              </Can>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        {(['', 'TASK', 'APPROVAL', 'MENTION', 'CHANGE'] as const).map((t) => (
          <button
            key={t}
            onClick={() => { setTypeFilter(t); setPage(1) }}
            className={`px-3 py-1 rounded-full text-xs transition-colors ${typeFilter === t ? 'bg-indigo-600 text-white' : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'}`}
          >
            {t === '' ? '全部' : TYPE_LABEL[t]}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {isLoading ? (
          <div className="text-center py-10 text-zinc-400 text-xs">加载中...</div>
        ) : list.length === 0 ? (
          <div className="text-center py-10 text-zinc-400 text-xs border border-dashed border-zinc-800 rounded-xl">收件箱已清空</div>
        ) : (
          list.map((item) => (
            <div key={item.id} className="flex items-center gap-3 bg-zinc-900/40 border border-zinc-800 rounded-lg px-4 py-3 hover:border-zinc-700">
              <input
                type="checkbox"
                checked={selected.has(item.id)}
                onChange={() => toggleSelect(item.id)}
                className="w-3.5 h-3.5 accent-indigo-500"
              />
              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-zinc-800 text-zinc-400 w-12 text-center">{TYPE_LABEL[item.type]}</span>
              <div className="flex-1 min-w-0">
                <div className="text-xs text-zinc-200 truncate">{item.title}</div>
                <div className="text-[10px] text-zinc-400 mt-0.5">{item.createdAt}</div>
              </div>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${STATUS_CLS[item.status]}`}>{item.status}</span>
            </div>
          ))
        )}
      </div>

      <Pagination
        total={data?.total ?? 0}
        page={page}
        pageSize={pageSize}
        totalPages={data?.totalPages}
        onPrev={() => setPage(p => p - 1)}
        onNext={() => setPage(p => p + 1)}
      />
    </div>
  )
}
