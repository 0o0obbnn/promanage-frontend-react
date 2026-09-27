/**
 * 内容流页（M3-09）。
 * 展示订阅内容流，接真实 /api/v1/feed。
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { FileText, CheckSquare, FolderGit2, GitPullRequest } from 'lucide-react'
import { feedApi } from '@/api/modules/feed'
import type { FeedItem, FeedType } from '@/api/modules/feed'
import { usePagination } from '@/lib/pagination'
import { Pagination } from '@/components/common/Pagination'
import { useTranslation } from 'react-i18next'

const TYPE_ICON: Record<FeedType, typeof FileText> = {
  project: FolderGit2,
  document: FileText,
  task: CheckSquare,
  change: GitPullRequest,
}

/**
 * Resolve a feed item to a navigation target.
 *
 * Prefers the canonical `entityUrl` shipped by the backend (same convention the
 * notification page uses). Falls back to a type-based path built from
 * `entityId` so jumping still works when the URL field is absent.
 */
function getFeedTarget(item: FeedItem): string {
  if (item.entityUrl) return item.entityUrl
  switch (item.type) {
    case 'project':
      return item.entityId ? `/projects/${item.entityId}` : '/projects'
    case 'document':
      return item.entityId ? `/documents/${item.entityId}` : '/documents'
    case 'change':
      return item.entityId ? `/changes/${item.entityId}` : '/changes'
    case 'task':
      return '/tasks'
    default:
      return '/'
  }
}

export function FeedPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { page, pageSize, setPage } = usePagination(20)
  const [typeFilter, setTypeFilter] = useState<FeedType | 'all'>('all')

  const { data, isLoading } = useQuery({
    queryKey: ['feed', { page, pageSize, type: typeFilter }],
    queryFn: () => feedApi.list({ page, pageSize, type: typeFilter }),
  })

  const list = data?.list ?? []

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-zinc-100">{t('views.feed.title')}</h1>
        <p className="text-xs text-zinc-400 mt-0.5">{t('views.feed.subtitle')}</p>
      </div>

      <div className="flex items-center gap-1.5">
        {(['all', 'project', 'task', 'document', 'change'] as const).map((ft) => (
          <button
            key={ft}
            onClick={() => { setTypeFilter(ft); setPage(1) }}
            className={`px-3 py-1 rounded-full text-xs transition-colors capitalize ${typeFilter === ft ? 'bg-indigo-600 text-white' : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'}`}
          >
            {ft === 'all' ? t('views.feed.all') : ft}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {isLoading ? (
          <div className="text-center py-10 text-zinc-400 text-xs">{t('common.loading')}</div>
        ) : list.length === 0 ? (
          <div className="text-center py-10 text-zinc-400 text-xs border border-dashed border-zinc-800 rounded-xl">{t('views.feed.empty')}</div>
        ) : (
          list.map((item) => {
            const Icon = TYPE_ICON[item.type] ?? FileText
            return (
              <div
                key={item.id}
                onClick={() => navigate(getFeedTarget(item))}
                className="flex items-start gap-3 bg-zinc-900/40 border border-zinc-800 rounded-lg px-4 py-3 hover:border-zinc-700 hover:bg-zinc-900/70 transition-colors cursor-pointer"
                title={t('views.feed.viewDetail')}
              >
                <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center shrink-0">
                  <Icon size={14} className="text-zinc-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-zinc-200">
                    <span className="font-medium">{item.creator.name}</span>
                    <span className="text-zinc-400 mx-1">{item.action}</span>
                    <span className="text-indigo-300">{item.title}</span>
                  </div>
                  {item.content && <p className="text-[10px] text-zinc-400 mt-1 line-clamp-2">{item.content}</p>}
                  <div className="text-[10px] text-zinc-400 mt-1">{item.createdAt}</div>
                </div>
              </div>
            )
          })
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
