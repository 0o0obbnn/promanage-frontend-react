/**
 * 文档关系链面板（M4 关系链对接）。
 * 展示显式关联（可删）+ 基于共享标签的推荐关联（可一键确认为显式关联）；
 * 通过全局搜索（type=document）选目标文档新建关系。
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { Link2, Plus, Trash2, Sparkles, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  getDocumentRelations,
  createDocumentRelation,
  deleteDocumentRelation,
  type DocumentRelationItem,
  type DocumentRelationType,
} from '@/api/modules/document'
import { search, SearchType } from '@/api/modules/search'

const RELATION_TYPE_KEYS: Record<string, string> = {
  REFERENCES: 'views.document.relations.typeReferences',
  DERIVED_FROM: 'views.document.relations.typeDerivedFrom',
  RELATED: 'views.document.relations.typeRelated',
}

const RELATION_TYPES: readonly DocumentRelationType[] = ['REFERENCES', 'DERIVED_FROM', 'RELATED']

function toRelationType(value: string): DocumentRelationType {
  return RELATION_TYPES.find((v) => v === value) ?? 'REFERENCES'
}

interface DocumentRelationsPanelProps {
  documentId: number
  canModify: boolean
}

export function DocumentRelationsPanel({ documentId, canModify }: DocumentRelationsPanelProps) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const navigate = useNavigate()

  const [adding, setAdding] = useState(false)
  const [relationType, setRelationType] = useState<DocumentRelationType>('REFERENCES')
  const [keyword, setKeyword] = useState('')
  const [showSearch, setShowSearch] = useState(false)

  const invalidate = () => void qc.invalidateQueries({ queryKey: ['document-relations', documentId] })

  const { data: relations = [], isLoading } = useQuery({
    queryKey: ['document-relations', documentId],
    queryFn: () => getDocumentRelations(documentId, 10),
    enabled: !!documentId,
  })

  const { data: searchResults } = useQuery({
    queryKey: ['document-relations', 'search', keyword],
    queryFn: () => search({ keyword, type: SearchType.document, pageSize: 8 }),
    enabled: showSearch && keyword.trim().length > 0,
  })

  const createMutation = useMutation({
    mutationFn: (targetDocumentId: number) =>
      createDocumentRelation(documentId, { targetDocumentId, relationType }),
    onSuccess: () => {
      toast.success(t('views.document.relations.createdToast'))
      setAdding(false)
      setKeyword('')
      setShowSearch(false)
      invalidate()
    },
    onError: (err: unknown) =>
      toast.error(t('views.document.relations.actionFailed', { error: err instanceof Error ? err.message : String(err) })),
  })

  const deleteMutation = useMutation({
    mutationFn: (relationId: number) => deleteDocumentRelation(documentId, relationId),
    onSuccess: () => {
      toast.success(t('views.document.relations.deletedToast'))
      invalidate()
    },
    onError: (err: unknown) =>
      toast.error(t('views.document.relations.actionFailed', { error: err instanceof Error ? err.message : String(err) })),
  })

  const explicit = relations.filter((r: DocumentRelationItem) => r.id != null)
  const recommended = relations.filter((r: DocumentRelationItem) => r.id == null)

  const renderRow = (r: DocumentRelationItem, isRecommended: boolean) => (
    <div key={`${r.id ?? 'rec'}-${r.target_document.id}`} className="flex items-center justify-between py-2 border-b border-zinc-800/60 last:border-0">
      <button
        type="button"
        onClick={() => navigate(`/documents/${r.target_document.id}`)}
        className="min-w-0 text-left group"
      >
        <div className="text-xs text-zinc-200 truncate group-hover:text-indigo-300 transition-colors">
          {r.target_document.title}
          <span className="ml-2 text-[10px] text-zinc-400">{t(RELATION_TYPE_KEYS[r.relation_type] ?? 'views.document.relations.typeRelated')}</span>
          {isRecommended && r.recommendation_reason?.confidenceScore != null && (
            <span className="ml-1 text-[10px] text-amber-400">
              {Math.round(r.recommendation_reason.confidenceScore * 100)}%
            </span>
          )}
        </div>
        {isRecommended && r.description && (
          <div className="text-[10px] text-zinc-400 truncate mt-0.5">
            <Sparkles size={10} className="inline mr-0.5" />
            {r.description}
          </div>
        )}
        {!isRecommended && r.created_by && (
          <div className="text-[10px] text-zinc-400 truncate mt-0.5">
            {t('views.document.relations.createdBy', { name: r.created_by.displayName })}
          </div>
        )}
      </button>
      {canModify && (
        <div className="shrink-0">
          {isRecommended ? (
            <Button
              onClick={() => createMutation.mutate(r.target_document.id)}
              disabled={createMutation.isPending}
              className="text-xs h-6 px-2 bg-transparent border border-zinc-800 text-zinc-300 hover:bg-zinc-900"
            >
              {t('views.document.relations.confirm')}
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                if (r.id != null) deleteMutation.mutate(r.id)
              }}
              disabled={deleteMutation.isPending}
              className="h-6 w-6 text-zinc-400 hover:text-red-400"
              aria-label={t('views.document.relations.delete')}
            >
              <Trash2 size={12} />
            </Button>
          )}
        </div>
      )}
    </div>
  )

  return (
    <div className="bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-4 space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
          <Link2 size={13} className="text-indigo-400" />
          {t('views.document.relations.title')}
        </h3>
        {canModify && !adding && (
          <Button
            onClick={() => setAdding(true)}
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-zinc-400 hover:text-indigo-300"
            aria-label={t('views.document.relations.add')}
          >
            <Plus size={13} />
          </Button>
        )}
      </div>

      {adding && (
        <div className="space-y-2 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-zinc-400">{t('views.document.relations.addTitle')}</Label>
            <button type="button" onClick={() => setAdding(false)} className="text-zinc-400 hover:text-zinc-200" aria-label={t('common.cancel')}>
              <X size={13} />
            </button>
          </div>
          <div className="flex gap-2">
            <select
              value={relationType}
              onChange={(e) => setRelationType(toRelationType(e.target.value))}
              className="flex-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="REFERENCES">{t('views.document.relations.typeReferences')}</option>
              <option value="DERIVED_FROM">{t('views.document.relations.typeDerivedFrom')}</option>
              <option value="RELATED">{t('views.document.relations.typeRelated')}</option>
            </select>
            <Button
              type="button"
              onClick={() => setShowSearch(true)}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8 shrink-0"
            >
              {t('views.document.relations.pickTarget')}
            </Button>
          </div>
          {showSearch && (
            <div className="space-y-1">
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={t('views.document.relations.searchPlaceholder')}
                className="bg-zinc-950 border-zinc-800 text-xs"
                autoFocus
              />
              {(searchResults?.list ?? []).filter((item) => item.id !== documentId).slice(0, 8).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => createMutation.mutate(item.id)}
                  disabled={createMutation.isPending}
                  className="w-full text-left px-2 py-1.5 rounded hover:bg-zinc-900 text-xs text-zinc-200 truncate"
                >
                  {item.title}
                  <span className="ml-2 text-[10px] text-zinc-400">#{item.id}</span>
                </button>
              ))}
              {keyword.trim().length > 0 && (searchResults?.list ?? []).length === 0 && (
                <p className="text-[10px] text-zinc-400 py-1">{t('views.document.relations.noSearchResult')}</p>
              )}
            </div>
          )}
        </div>
      )}

      {isLoading ? (
        <p className="text-xs text-zinc-400">{t('views.document.relations.loading')}</p>
      ) : relations.length === 0 ? (
        <p className="text-xs text-zinc-400 italic">{t('views.document.relations.empty')}</p>
      ) : (
        <div>
          {explicit.map((r) => renderRow(r, false))}
          {recommended.length > 0 && (
            <p className="text-[10px] text-zinc-400 pt-2 pb-1">{t('views.document.relations.recommendedSection')}</p>
          )}
          {recommended.map((r) => renderRow(r, true))}
        </div>
      )}
    </div>
  )
}
