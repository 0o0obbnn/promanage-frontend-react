import React, { useState, useEffect } from 'react'
import { MessageSquare, Lightbulb, Check, RotateCcw, X, ChevronDown, ChevronUp, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { cn } from '@/utils/cn'
import type { DocumentComment } from '@/types/document'
import { useAuthStore } from '@/stores/useAuthStore'
import { format } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { useTranslation } from 'react-i18next'


interface AnnotationSidebarProps {
  comments: DocumentComment[]
  documentId: number
  canModify: boolean
  /** Whether the document content is Markdown (enables inline text selection) */
  isMarkdown?: boolean
  preFilledOriginalText?: string
  preFilledAnchor?: string
  onClearPreFill?: () => void
  onAddComment: (content: string) => Promise<void>
  onAddAnnotation: (data: {
    content?: string
    originalText: string
    suggestedText: string
    annotationAnchor?: string
  }) => Promise<void>
  onAccept: (commentId: number) => Promise<void>
  onUndoAccept: (commentId: number) => Promise<void>
  onDelete: (commentId: number) => Promise<void>
  isSubmittingComment?: boolean
}

/** Status badge for annotation */
const AnnotationStatusBadge: React.FC<{ status: DocumentComment['status'] }> = ({ status }) => {
  const { t } = useTranslation()
  if (status === 'ACCEPTED') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
        {t('views.document.annotation.accepted')}
      </span>
    )
  }
  if (status === 'REJECTED') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">
        {t('views.document.annotation.rejected')}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
      {t('views.document.annotation.pending')}
    </span>
  )
}

/** Diff view: shows original text (red) vs suggested text (green) */
const AnnotationDiff: React.FC<{ originalText: string; suggestedText: string }> = ({
  originalText,
  suggestedText,
}) => (
  <div className="mt-2 rounded-md border border-zinc-800 bg-zinc-950/40 text-xs font-mono overflow-hidden">
    <div className="flex items-start gap-1 px-3 py-2 bg-red-950/20 border-b border-zinc-800/40">
      <span className="text-red-400 font-bold mt-0.5 shrink-0">−</span>
      <span className="text-red-400 leading-relaxed line-through break-all">{originalText}</span>
    </div>
    <div className="flex items-start gap-1 px-3 py-2 bg-emerald-950/20">
      <span className="text-emerald-400 font-bold mt-0.5 shrink-0">+</span>
      <span className="text-emerald-400 leading-relaxed break-all">{suggestedText}</span>
    </div>
  </div>
)

/**
 * Resolve an `annotationAnchor` string to a DOM element in the document view.
 *
 * Anchors are free-form labels produced by the document detail page, e.g.
 *   - "Word段落批注"
 *   - "Excel单元格 [Sheet1!A1]"  /  "Excel单元格 [A1]"
 *   - "Markdown段落批注"
 * Some may also be raw DOM ids / cell coordinates ("A1", "p-3").
 *
 * Resolution strategy (first hit wins):
 *   1. direct element id match
 *   2. element with `data-anchor` attribute matching the whole anchor
 *   3. Excel cell coordinate extracted via regex → match XlsxPreview's cell,
 *      which renders `title="A1: value"` on each <td>.
 */
function resolveAnchorElement(anchor: string): HTMLElement | null {
  if (!anchor) return null

  // 1. raw id
  const byId = document.getElementById(anchor)
  if (byId) return byId

  // 2. data-anchor attribute
  const byData = document.querySelector<HTMLElement>(`[data-anchor="${CSS.escape(anchor)}"]`)
  if (byData) return byData

  // 3. Excel cell coordinate — "A1" optionally prefixed by "Sheet!"
  //    e.g. "Excel单元格 [Sheet1!A1]" → "A1"
  const cellMatch = anchor.match(/([A-Za-z]+[0-9]+)/g)
  const coord = cellMatch ? cellMatch[cellMatch.length - 1] : null
  if (coord) {
    // XlsxPreview renders title="<coord>: <value>" on each cell <td>.
    const cellEl = document.querySelector<HTMLElement>(`td[title^="${coord}:"]`)
    if (cellEl) return cellEl
  }

  return null
}

/** Scroll an element into view and flash a highlight so the user notices it. */
function highlightElement(el: HTMLElement) {
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  // brief ring flash (re-uses Tailwind ring utilities, then auto-clears)
  el.classList.add('ring-2', 'ring-amber-400', 'ring-inset')
  window.setTimeout(() => {
    el.classList.remove('ring-2', 'ring-amber-400', 'ring-inset')
  }, 1800)
}

/** Single annotation card */
const AnnotationCard: React.FC<{
  comment: DocumentComment
  currentUserId?: number
  canModify: boolean
  onAccept: (id: number) => Promise<void>
  onUndoAccept: (id: number) => Promise<void>
  onDelete: (id: number) => Promise<void>
}> = ({ comment, currentUserId, canModify, onAccept, onUndoAccept, onDelete }) => {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const isAnnotation = comment.commentType === 'SUGGESTION'
  const isAccepted = comment.status === 'ACCEPTED'
  const isOwner = currentUserId === comment.authorId

  const handleAccept = async () => {
    setIsLoading(true)
    try {
      await onAccept(comment.id)
    } finally {
      setIsLoading(false)
    }
  }

  const handleUndo = async () => {
    setIsLoading(true)
    try {
      await onUndoAccept(comment.id)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = () => {
    setConfirmOpen(true)
  }

  const handleAnchorJump = () => {
    const anchor = comment.annotationAnchor
    if (!anchor) return
    const el = resolveAnchorElement(anchor)
    if (el) {
      highlightElement(el)
    } else {
      // No matching DOM element (e.g. page not scrolled to that section, or
      // anchor is purely descriptive). Log intent so behaviour is observable
      // and the UX is still "interactive" rather than inert text.
      console.info('[AnnotationSidebar] anchor jump target not found:', anchor)
    }
  }

  const confirmDelete = async () => {
    setConfirmOpen(false)
    setIsLoading(true)
    try {
      await onDelete(comment.id)
    } finally {
      setIsLoading(false)
    }
  }

  const authorName = comment.author?.name || comment.authorName || t('views.document.annotation.unknownUser')
  const authorAvatar = comment.author?.avatar || comment.authorAvatar

  return (
    <div
      className={cn(
        'group relative rounded-xl border transition-all duration-200 hover:shadow-lg hover:shadow-black/25',
        isAnnotation && isAccepted
          ? 'border-emerald-500/20 bg-emerald-500/5 hover:border-emerald-500/30'
          : isAnnotation
          ? 'border-amber-500/20 bg-amber-500/5 hover:border-amber-500/30'
          : 'border-zinc-800 bg-zinc-900/10 hover:border-zinc-750'
      )}
    >
      {/* Card header */}
      <div className="flex items-start justify-between gap-2 px-3 pt-3 pb-2">
        <div className="flex items-center gap-2 min-w-0">
          {/* Avatar */}
          <div className="h-7 w-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold shrink-0 overflow-hidden">
            {authorAvatar ? (
              <img src={authorAvatar} alt={authorName} className="h-full w-full object-cover" />
            ) : (
              <User className="h-3.5 w-3.5 text-zinc-350" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-zinc-200 truncate">{authorName}</p>
            <p className="text-[10px] text-zinc-400 font-mono">
              {comment.createdAt
                ? format(new Date(comment.createdAt), 'MM/dd HH:mm', { locale: zhCN })
                : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {isAnnotation && <AnnotationStatusBadge status={comment.status} />}
          <button
            onClick={() => setExpanded((v) => !v)}
            className="p-0.5 text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Card body */}
      {expanded && (
        <div className="px-3 pb-3">
          {/* Comment text */}
          {comment.content && (
            <p className="text-sm text-zinc-300 leading-relaxed mb-2 whitespace-pre-wrap">{comment.content}</p>
          )}

          {/* Diff block for SUGGESTION */}
          {isAnnotation && comment.originalText && comment.suggestedText && (
            <AnnotationDiff originalText={comment.originalText} suggestedText={comment.suggestedText} />
          )}

          {/* Anchor label — click to jump to / highlight the anchor in the document */}
          {comment.annotationAnchor && (
            <button
              type="button"
              onClick={handleAnchorJump}
              title={t('views.document.annotation.anchorJumpHint')}
              className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-zinc-400 hover:text-amber-300 font-mono cursor-pointer transition-colors"
            >
              📍 {comment.annotationAnchor}
            </button>
          )}

          {/* Action buttons */}
          <div className="flex items-center gap-1.5 mt-2.5">
            {/* Accept / Undo for suggestion */}
            {isAnnotation && canModify && (
              <>
                {!isAccepted ? (
                  <Button
                    size="sm"
                    variant="default"
                    className="h-6 px-2 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                    onClick={handleAccept}
                    disabled={isLoading}
                  >
                    <Check className="h-3 w-3" />
                    {t('views.document.common.accept')}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 px-2 text-xs text-amber-400 border-amber-500/30 bg-transparent hover:bg-amber-500/10 hover:text-amber-300 gap-1"
                    onClick={handleUndo}
                    disabled={isLoading}
                  >
                    <RotateCcw className="h-3 w-3" />
                    {t('views.document.common.undoAccept')}
                  </Button>
                )}
              </>
            )}

            {/* Delete button for owner or admin */}
            {(isOwner || canModify) && (
              <button
                className="ml-auto p-1.5 text-zinc-400 hover:text-red-400 hover:bg-zinc-800/40 rounded transition-all opacity-0 group-hover:opacity-100"
                onClick={handleDelete}
                disabled={isLoading}
                title={t('views.document.common.delete')}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
      <ConfirmDialog
        open={confirmOpen}
        message={t('views.document.annotation.deleteConfirm')}
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}

/** Add annotation form */
const AddAnnotationForm: React.FC<{
  initialOriginalText?: string
  initialAnchor?: string
  onSubmit: (data: { originalText: string; suggestedText: string; content?: string; annotationAnchor?: string }) => Promise<void>
  onCancel: () => void
}> = ({ initialOriginalText = '', initialAnchor = '', onSubmit, onCancel }) => {
  const { t } = useTranslation()
  const [originalText, setOriginalText] = useState(initialOriginalText)
  const [suggestedText, setSuggestedText] = useState('')
  const [note, setNote] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    setOriginalText(initialOriginalText)
  }, [initialOriginalText])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!originalText.trim() || !suggestedText.trim()) return
    setIsSubmitting(true)
    try {
      await onSubmit({
        originalText: originalText.trim(),
        suggestedText: suggestedText.trim(),
        content: note.trim() || undefined,
        annotationAnchor: initialAnchor.trim() || undefined
      })
      setOriginalText('')
      setSuggestedText('')
      setNote('')
      onCancel()
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-3">
      <p className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
        <Lightbulb className="h-3.5 w-3.5" />
        {t('views.document.annotation.formTitle')}
      </p>
      {initialAnchor && (
        <div className="text-[10px] text-zinc-400 font-mono bg-zinc-950/40 px-2 py-1 rounded border border-zinc-800/40">
          {t('views.document.annotation.anchorLabel', { anchor: initialAnchor })}
        </div>
      )}
      <div className="space-y-1">
        <label className="text-[11px] text-zinc-400 font-medium">{t('views.document.annotation.originalTextLabel')}</label>
        <Input
          value={originalText}
          onChange={(e) => setOriginalText(e.target.value)}
          placeholder={t('views.document.annotation.originalTextPlaceholder')}
          className="h-8 text-sm bg-zinc-950/40 border-zinc-800 text-zinc-200 placeholder:text-zinc-555 focus-visible:ring-amber-500/30 focus-visible:border-amber-500"
          required
        />
      </div>
      <div className="space-y-1">
        <label className="text-[11px] text-zinc-400 font-medium">{t('views.document.annotation.suggestedLabel')}</label>
        <Input
          value={suggestedText}
          onChange={(e) => setSuggestedText(e.target.value)}
          placeholder={t('views.document.annotation.suggestedPlaceholder')}
          className="h-8 text-sm bg-zinc-950/40 border-zinc-800 text-zinc-200 placeholder:text-zinc-555 focus-visible:ring-amber-500/30 focus-visible:border-amber-500"
          required
        />
      </div>
      <div className="space-y-1">
        <label className="text-[11px] text-zinc-400 font-medium">{t('views.document.annotation.noteLabel')}</label>
        <textarea
          value={note}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNote(e.target.value)}
          placeholder={t('views.document.annotation.notePlaceholder')}
          className="flex min-h-[60px] w-full rounded-md border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-sm placeholder:text-zinc-555 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-500/30 disabled:cursor-not-allowed disabled:opacity-50 min-h-16 text-sm resize-none text-zinc-200"
          rows={2}
        />
      </div>
      {/* Preview diff */}
      {originalText && suggestedText && (
        <AnnotationDiff originalText={originalText} suggestedText={suggestedText} />
      )}
      <div className="flex gap-2 justify-end pt-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 text-xs text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
          onClick={onCancel}
        >
          {t('views.document.common.cancel')}
        </Button>
        <Button
          type="submit"
          size="sm"
          className="h-7 text-xs bg-amber-600 hover:bg-amber-700 text-white"
          disabled={isSubmitting || !originalText.trim() || !suggestedText.trim()}
        >
          {isSubmitting ? t('views.document.annotation.submitLoading') : t('views.document.annotation.submitAnnotation')}
        </Button>
      </div>
    </form>
  )
}

/**
 * AnnotationSidebar — Google Docs-style annotation panel
 *
 * Shows two sections:
 * 1. Annotation Suggestions (SUGGESTION type) with accept/undo controls
 * 2. Normal Comments (NORMAL type) for discussion
 */
export const AnnotationSidebar: React.FC<AnnotationSidebarProps> = ({
  comments,
  documentId: _documentId,
  canModify,
  preFilledOriginalText,
  preFilledAnchor,
  onClearPreFill,
  onAddComment,
  onAddAnnotation,
  onAccept,
  onUndoAccept,
  onDelete,
  isSubmittingComment,
}) => {
  const { userInfo } = useAuthStore()
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<'annotation' | 'comment'>('annotation')
  const [commentText, setCommentText] = useState('')
  const [showAnnotationForm, setShowAnnotationForm] = useState(false)

  // React to prefilled inputs from parent selection
  React.useEffect(() => {
    if (preFilledOriginalText) {
      setActiveTab('annotation')
      setShowAnnotationForm(true)
    }
  }, [preFilledOriginalText])

  const annotations = comments.filter((c) => c.commentType === 'SUGGESTION')
  const normalComments = comments.filter((c) => c.commentType !== 'SUGGESTION')

  const pendingCount = annotations.filter((a) => a.status === 'PENDING').length
  const acceptedCount = annotations.filter((a) => a.status === 'ACCEPTED').length

  const submitComment = async () => {
    if (!commentText.trim()) return
    await onAddComment(commentText.trim())
    setCommentText('')
  }

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await submitComment()
  }

  return (
    <div className="flex flex-col h-full bg-transparent">
      {/* Tab bar */}
      <div className="flex border-b border-zinc-800 shrink-0">
        <button
          onClick={() => setActiveTab('annotation')}
          className={cn(
            'flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-all',
            activeTab === 'annotation'
              ? 'text-amber-400 border-b-2 border-amber-500 bg-amber-500/5'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/10'
          )}
        >
          <Lightbulb className="h-3.5 w-3.5" />
          {t('views.document.annotation.tabAnnotation')}
          {pendingCount > 0 && (
            <span className="inline-flex items-center justify-center h-4 min-w-4 px-1 rounded-full text-[10px] bg-amber-500 text-white font-bold">
              {pendingCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('comment')}
          className={cn(
            'flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-all',
            activeTab === 'comment'
              ? 'text-indigo-400 border-b-2 border-indigo-500 bg-indigo-500/5'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/10'
          )}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          {t('views.document.annotation.tabComment')}
          {normalComments.length > 0 && (
            <span className="inline-flex items-center justify-center h-4 min-w-4 px-1 rounded-full text-[10px] bg-indigo-500 text-white font-bold">
              {normalComments.length}
            </span>
          )}
        </button>
      </div>

      {/* ── ANNOTATION TAB ── */}
      {activeTab === 'annotation' && (
        <div className="flex flex-col h-full overflow-hidden">
          {/* Stats bar */}
          <div className="flex items-center justify-between px-3 py-2 bg-zinc-900/20 border-b border-zinc-800 shrink-0">
            <div className="flex gap-3 text-[11px] text-zinc-400">
              <span className="text-amber-400 font-medium">{t('views.document.annotation.pendingCount', { count: pendingCount })}</span>
              <span className="text-emerald-400 font-medium">{t('views.document.annotation.acceptedCount', { count: acceptedCount })}</span>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="h-6 px-2 text-[11px] border-amber-500/30 text-amber-400 bg-transparent hover:bg-amber-500/10 hover:border-amber-500/50"
              onClick={() => setShowAnnotationForm((v) => !v)}
            >
              <Lightbulb className="h-3 w-3 mr-1" />
              {t('views.document.annotation.addAnnotation')}
            </Button>
          </div>

          {/* Annotation form */}
          {showAnnotationForm && (
            <div className="px-3 pt-3 shrink-0">
              <AddAnnotationForm
                initialOriginalText={preFilledOriginalText}
                initialAnchor={preFilledAnchor}
                onSubmit={async (data) => {
                  await onAddAnnotation(data)
                  if (onClearPreFill) onClearPreFill()
                }}
                onCancel={() => {
                  setShowAnnotationForm(false)
                  if (onClearPreFill) onClearPreFill()
                }}
              />
            </div>
          )}

          {/* Annotation list */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5">
            {annotations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Lightbulb className="h-8 w-8 text-zinc-700 mb-2" />
                <p className="text-sm text-zinc-400">{t('views.document.annotation.emptyAnnotation')}</p>
                <p className="text-xs text-zinc-400 mt-1">{t('views.document.annotation.emptyAnnotationHint')}</p>
              </div>
            ) : (
              annotations.map((annotation) => (
                <AnnotationCard
                  key={annotation.id}
                  comment={annotation}
                  currentUserId={userInfo?.id}
                  canModify={canModify}
                  onAccept={onAccept}
                  onUndoAccept={onUndoAccept}
                  onDelete={onDelete}
                />
              ))
            )}
          </div>
        </div>
      )}

      {/* ── COMMENT TAB ── */}
      {activeTab === 'comment' && (
        <div className="flex flex-col h-full overflow-hidden">
          {/* Comment list */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5">
            {normalComments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <MessageSquare className="h-8 w-8 text-zinc-700 mb-2" />
                <p className="text-sm text-zinc-400">{t('views.document.annotation.emptyComment')}</p>
                <p className="text-xs text-zinc-400 mt-1">{t('views.document.annotation.emptyCommentHint')}</p>
              </div>
            ) : (
              normalComments.map((comment) => (
                <AnnotationCard
                  key={comment.id}
                  comment={comment}
                  currentUserId={userInfo?.id}
                  canModify={canModify}
                  onAccept={onAccept}
                  onUndoAccept={onUndoAccept}
                  onDelete={onDelete}
                />
              ))
            )}
          </div>

          {/* Comment input */}
          <form onSubmit={handleCommentSubmit} className="px-3 pb-3 pt-2 border-t border-zinc-800 shrink-0">
            <textarea
              value={commentText}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setCommentText(e.target.value)}
              placeholder={t('views.document.annotation.commentPlaceholder')}
              className="flex min-h-[80px] w-full rounded-md border border-zinc-800 bg-zinc-950/40 text-zinc-200 px-3 py-2 text-sm shadow-sm placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-50 min-h-20 text-sm resize-none"
              rows={3}
              onKeyDown={(e: React.KeyboardEvent<HTMLTextAreaElement>) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  submitComment()
                }
              }}
            />
            <div className="flex justify-end mt-2">
              <Button
                type="submit"
                size="sm"
                className="h-7 text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
                disabled={!commentText.trim() || isSubmittingComment}
              >
                {t('views.document.annotation.publish')}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
