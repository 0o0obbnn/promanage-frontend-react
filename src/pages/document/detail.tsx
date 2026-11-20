import React, { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  User,
  Clock,
  Download,
  Trash2,
  Edit,
  History,
  AlertTriangle,
  Upload,
  Check
} from 'lucide-react'
import MDEditor from '@uiw/react-md-editor'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/useAuthStore'
import { Can } from '@/components/common/Can'
import {
  useDocumentDetail,
  useDocumentVersions,
  useDocumentComments,
  useRollbackVersion,
  useAddComment,
  useDeleteComment,
  useDeleteDocument,
  useUpdateDocument,
  useUploadDocumentVersion,
  useAddAnnotation,
  useAcceptAnnotation,
  useUndoAcceptAnnotation
} from '@/hooks/useDocument'
import { DocumentStatusBadge } from './components/DocumentStatusBadge'
import { DOCUMENT_STATUSES, DOCUMENT_STATUS_LABEL, isDocumentStatus } from './components/documentStatus'
import { DocumentTypeIcon } from './components/DocumentTypeIcon'
import { DocumentFormModal } from './components/DocumentFormModal'
import { MarkdownEditorPanel } from './components/MarkdownEditorPanel'
import { DocumentDiffModal } from './components/DocumentDiffModal'
import { AnnotationSidebar } from './components/AnnotationSidebar'
import { DocumentRelationsPanel } from './components/DocumentRelationsPanel'
import { DocxPreview } from './components/DocxPreview'
import { XlsxPreview } from './components/XlsxPreview'
import { PdfPreview } from './components/PdfPreview'
import { MarkdownFilePreview } from './components/MarkdownFilePreview'
import { ImagePreview } from './components/ImagePreview'
import { DocumentViewerToolbar } from './components/DocumentViewerToolbar'
import * as XLSX from 'xlsx'
import { cn } from '@/utils/cn'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { useTranslation } from 'react-i18next'

interface ConfirmState {
  open: boolean
  message: string
  action: () => void
  variant?: 'danger' | 'default'
}
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog'
import { format } from 'date-fns'

export const DocumentDetail = () => {
  const { id } = useParams<{ id: string }>()
  // 脏 URL（非数字 id）归一为 0：query enabled 以 !!id 判定即不再发 /documents/NaN 请求，页面落入"加载失败"分支
  const documentId = Number.isFinite(Number(id)) ? Number(id) : 0
  const navigate = useNavigate()
  
  const { userInfo, hasPermission } = useAuthStore()
    const { t } = useTranslation()

  // API Hooks
  const { data: doc, isLoading: isDocLoading, error: docError } = useDocumentDetail(documentId)
  const { data: versions = [] } = useDocumentVersions(documentId)
  const { data: comments = [] } = useDocumentComments(documentId)
  
  const rollbackMutation = useRollbackVersion(documentId)
  const addCommentMutation = useAddComment(documentId)
  const deleteCommentMutation = useDeleteComment(documentId)
  const deleteDocMutation = useDeleteDocument()
  const updateDocMutation = useUpdateDocument()
  const uploadVersionMutation = useUploadDocumentVersion(documentId)
  const addAnnotationMutation = useAddAnnotation(documentId)
  const acceptAnnotationMutation = useAcceptAnnotation(documentId)
  const undoAcceptAnnotationMutation = useUndoAcceptAnnotation(documentId)


  // Modals / Local UI state
  const [formOpen, setFormOpen] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [diffOpen, setDiffOpen] = useState(false)
  
  // Diff selection state
  const [selectedVersions, setSelectedVersions] = useState<number[]>([])
  const [confirmState, setConfirmState] = useState<ConfirmState>({ open: false, message: '', action: () => {} })
  
  // Version Upload State
  const [versionFile, setVersionFile] = useState<File | null>(null)
  const [versionChanges, setVersionChanges] = useState('')

  // Prefilled annotation selection state
  const [preFilledOriginalText, setPreFilledOriginalText] = useState('')
  const [preFilledAnchor, setPreFilledAnchor] = useState('')

  // Viewer states
  const [zoom, setZoom] = useState(100)
  const [paperMode, setPaperMode] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isExcelModified, setIsExcelModified] = useState(false)
  const [activeWorkbook, setActiveWorkbook] = useState<XLSX.WorkBook | null>(null)
  const [saveVersionModalOpen, setSaveVersionModalOpen] = useState(false)
  const [isEditingMarkdown, setIsEditingMarkdown] = useState(false)
  const [excelChangesComment, setExcelChangesComment] = useState('')

  const handleSaveExcelVersion = async () => {
    if (!activeWorkbook || !doc) return
    try {
      const outputBuffer = XLSX.write(activeWorkbook, { bookType: 'xlsx', type: 'array' })
      const blob = new Blob([outputBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      const file = new File([blob], doc.name, { type: blob.type })

      const formData = new FormData()
      formData.append('file', file)
      formData.append('changes', excelChangesComment.trim() || t('views.document.preview.xlsxToolbarTitle'))

      await uploadVersionMutation.mutateAsync(formData)
      setIsExcelModified(false)
      setSaveVersionModalOpen(false)
      setExcelChangesComment('')
    } catch (err: unknown) {
      toast.error(t('toast.document.saveExcelVersionFailed', { error: err instanceof Error ? err.message : String(err) }))
    }
  }

  const handleMarkdownSelection = () => {
    const selection = window.getSelection()
    if (selection) {
      const selectedText = selection.toString().trim()
      if (selectedText) {
        setPreFilledOriginalText(selectedText)
        setPreFilledAnchor(t('views.document.detail.markdownContent'))
      }
    }
  }

  // Role / Perm Check
  const isAuthor = doc?.author.id === userInfo?.id
  // 后端文档更新端点用 document:update（DocumentActionController.java:129），对齐之
  const isPmOrAdmin = hasPermission('document:update');
  const canModify = isAuthor || isPmOrAdmin

  // A document is considered an editable markdown only if it has a markdown content type or .md extension
  // and is NOT mapped to any binary fileType (like WORD, EXCEL, PDF, IMAGE, etc.).
  // 后端 DocumentResponse 用 type 字段（MD=Markdown），contentType 缺失时按 type/扩展名推断。
  const isEditableMarkdown = doc
    ? (doc.contentType === 'markdown' || doc.fileType === 'MD' || doc.name.toLowerCase().endsWith('.md')) &&
      !['WORD', 'EXCEL', 'PDF', 'IMAGE', 'VIDEO', 'AUDIO', 'ZIP'].includes(doc.fileType)
    : false


  const handleRollback = (versionId: number, verString: string) => {
    setConfirmState({
      open: true,
      message: t('views.document.detail.rollbackConfirm', { version: verString }),
      action: () => {
        rollbackMutation.mutateAsync(versionId).catch(() => toast.error(t('toast.document.rollbackFailed')))
      },
    })
  }

  const handleDocDelete = () => {
    setConfirmState({
      open: true,
      message: t('views.document.detail.deleteConfirm'),
      action: () => {
        deleteDocMutation.mutateAsync({ id: documentId, projectId: doc?.projectId })
          .then(() => navigate('/documents'))
          .catch(() => toast.error(t('toast.document.deleteFailed')))
      },
      variant: 'danger',
    })
  }

  const handleVersionUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!versionFile) {
      toast.error(t('toast.document.selectFileToUpload'))
      return
    }
    if (!versionChanges.trim()) {
      toast.error(t('toast.document.enterVersionChanges'))
      return
    }

    const formData = new FormData()
    formData.append('file', versionFile)
    formData.append('changes', versionChanges.trim())

    try {
      await uploadVersionMutation.mutateAsync(formData)
      setUploadOpen(false)
      setVersionFile(null)
      setVersionChanges('')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('views.document.detail.uploadVersionFailed'))
    }
  }

  const handleVersionSelect = (id: number) => {
    setSelectedVersions((prev) => {
      if (prev.includes(id)) {
        return prev.filter((vId) => vId !== id)
      }
      if (prev.length >= 2) {
        return [prev[1] ?? 0, id]
      }
      return [...prev, id]
    })
  }

  const sortedSelectedVersionObjects = React.useMemo(() => {
    if (selectedVersions.length !== 2) return null
    const ver1 = versions.find((v) => v.id === selectedVersions[0])
    const ver2 = versions.find((v) => v.id === selectedVersions[1])
    if (!ver1 || !ver2) return null
    // Sort so earlier version is 'from' and later is 'to'
    return ver1.id < ver2.id ? { from: ver1, to: ver2 } : { from: ver2, to: ver1 }
  }, [selectedVersions, versions])

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return '-'
    try {
      return format(new Date(dateStr), 'yyyy-MM-dd HH:mm:ss')
    } catch {
      return dateStr
    }
  }

  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
  }

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!doc) return
    const newStatus = e.target.value
    if (!isDocumentStatus(newStatus) || newStatus === doc.status) return
    updateDocMutation.mutate(
      { id: documentId, data: { status: newStatus } },
      {
        onError: (err) => {
          toast.error(t('toast.document.statusChangeFailed', { error: err instanceof Error ? err.message : String(err) }))
        },
      }
    )
  }

  if (isDocLoading) {
    return (
      <div className="flex justify-center items-center py-40">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-550" />
      </div>
    )
  }

  if (docError || !doc) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-zinc-900/10 border border-zinc-800 rounded-xl max-w-lg mx-auto mt-10">
        <AlertTriangle size={40} className="text-red-500 mb-3" />
        <h3 className="text-sm font-semibold text-zinc-200 mb-1">{t('views.document.detail.loadFailed')}</h3>
        <p className="text-xs text-zinc-400 mb-6">{t('views.document.detail.loadFailedHint')}</p>
        <Link to="/documents">
          <Button variant="outline" className="bg-zinc-850 border border-zinc-750 text-zinc-300">
            {t('views.document.detail.backToCenter')}
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-2">
        <Link
          to="/documents"
          className="inline-flex items-center gap-1 text-xs text-zinc-450 hover:text-zinc-300 transition-colors w-fit"
        >
          <ArrowLeft size={12} />
          {t('views.document.detail.backToList')}
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <DocumentTypeIcon type={doc.fileType} className="h-7 w-7" />
            <div>
              <h1 className="text-xl font-bold text-zinc-100">{doc.name}</h1>
              <div className="flex items-center gap-2 mt-1 flex-wrap text-xs text-zinc-400">
                <span>V{doc.version}</span>
                <span>•</span>
                <span>{doc.projectName || t('views.document.common.publicLibrary')}</span>
                <span>•</span>
                <span className="font-mono">{formatDateTime(doc.updatedAt)} {t('views.document.detail.updatedAt')}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <DocumentStatusBadge status={doc.status} className="text-sm px-3 py-1" />
          </div>
        </div>
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left main content block */}
        <div className="lg:col-span-8 space-y-6">
          {/* Document Content / Preview Panel */}
          <div
            className={cn(
              "bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl overflow-hidden flex flex-col transition-all",
              isFullscreen ? "fixed inset-0 z-50 bg-zinc-950 p-4 h-screen w-screen" : "space-y-4 p-6"
            )}
            style={isFullscreen ? {} : { boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
          >
            {!isFullscreen && (
              <h3 className="text-xs font-semibold text-zinc-450 uppercase tracking-wider border-b border-zinc-855 pb-2.5">
                {t('views.document.detail.previewTitle')}
              </h3>
            )}

            {doc.url && (
              <DocumentViewerToolbar
                title={doc.name}
                version={doc.version}
                zoom={zoom}
                onZoomChange={setZoom}
                isFullscreen={isFullscreen}
                onToggleFullscreen={() => setIsFullscreen(!isFullscreen)}
                paperMode={['WORD', 'MD'].includes(doc.fileType || '') ? paperMode : undefined}
                onTogglePaperMode={['WORD', 'MD'].includes(doc.fileType || '') ? () => setPaperMode(!paperMode) : undefined}
                downloadUrl={doc.url}
                showEditActions={doc.fileType === 'EXCEL'}
                isModified={isExcelModified}
                onSave={() => setSaveVersionModalOpen(true)}
                isSaveLoading={uploadVersionMutation.isPending}
              />
            )}

            <div className="pt-2 flex-1 overflow-auto">
              {doc.fileType === 'WORD' ? (
                <DocxPreview
                  url={doc.url}
                  zoom={zoom}
                  paperMode={paperMode}
                  onTextSelect={(selectedText) => {
                    setPreFilledOriginalText(selectedText)
                    setPreFilledAnchor(t('views.document.detail.wordAnchor'))
                  }}
                />
              ) : doc.fileType === 'EXCEL' ? (
                <XlsxPreview
                  url={doc.url}
                  zoom={zoom}
                  workbook={activeWorkbook}
                  setWorkbook={setActiveWorkbook}
                  onModified={() => setIsExcelModified(true)}
                  onCellSelect={(coordinate, val) => {
                    setPreFilledOriginalText(val)
                    setPreFilledAnchor(t('views.document.detail.excelAnchor', { coordinate }))
                  }}
                />
              ) : doc.fileType === 'PDF' ? (
                <PdfPreview url={doc.url} zoom={zoom} />
              ) : doc.fileType === 'IMAGE' ? (
                <ImagePreview url={doc.url} name={doc.name} />
              ) : isEditableMarkdown && !doc.url && isEditingMarkdown ? (
                <MarkdownEditorPanel
                  documentId={doc.id}
                  version={doc.version}
                  initialContent={doc.description ?? ''}
                  onExit={() => setIsEditingMarkdown(false)}
                />
              ) : isEditableMarkdown && !doc.url ? (
                <div
                  className="prose prose-invert max-w-none font-sans"
                  data-color-mode="dark"
                  onMouseUp={handleMarkdownSelection}
                >
                  {canModify && (
                    <div className="mb-2 flex justify-end">
                      <Button
                        onClick={() => setIsEditingMarkdown(true)}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-7 px-2"
                      >
                        {t('views.document.editSession.enterEdit')}
                      </Button>
                    </div>
                  )}
                  <MDEditor.Markdown
                    source={doc.description || t('views.document.common.noContent')}
                    style={{ background: 'transparent', color: '#e4e4e7' }}
                  />
                </div>
              ) : isEditableMarkdown ? (
                <MarkdownFilePreview
                  url={doc.url}
                  onTextSelect={(selectedText) => {
                    setPreFilledOriginalText(selectedText)
                    setPreFilledAnchor(t('views.document.detail.markdownAnchor'))
                  }}
                />
              ) : (
                <div className="flex flex-col items-center justify-center p-12 bg-zinc-950/20 border border-zinc-850 rounded-lg text-center">
                  <DocumentTypeIcon type={doc.fileType} className="h-12 w-12 mb-3 text-zinc-550" />
                  <p className="text-sm text-zinc-300 font-medium">{doc.name}</p>
                  <p className="text-xs text-zinc-550 mt-1">{t('views.document.detail.unsupportedPreview', { type: doc.fileType })}</p>
                  {doc.url && (
                    <a href={doc.url} download className="mt-4">
                      <Button className="bg-indigo-650 hover:bg-indigo-700 text-xs gap-1.5">
                        <Download size={14} />
                        {t('views.document.detail.downloadFile', { size: formatBytes(doc.size) })}
                      </Button>
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Custom Dialog Modal for Saving Excel Changelog */}
            <Dialog open={saveVersionModalOpen} onOpenChange={setSaveVersionModalOpen}>
              <DialogContent className="bg-zinc-900 border border-zinc-800 text-zinc-200">
                <DialogHeader>
                  <DialogTitle className="text-zinc-100">{t('views.document.detail.excelSaveTitle')}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4 text-sm">
                  <div className="space-y-1">
                    <Label htmlFor="changes" className="text-zinc-400">{t('views.document.detail.excelChangelogLabel')}</Label>
                    <input
                      id="excel-changes-input"
                      value={excelChangesComment}
                      onChange={(e) => setExcelChangesComment(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-zinc-200 outline-none focus:border-indigo-600"
                      placeholder={t('views.document.detail.excelChangelogPlaceholder')}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="ghost" onClick={() => setSaveVersionModalOpen(false)}>{t('views.document.common.cancel')}</Button>
                  <Button onClick={handleSaveExcelVersion} className="bg-indigo-600 hover:bg-indigo-500 text-white">{t('views.document.detail.excelConfirmSave')}</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {/* Versions History Panel */}
          <div
            className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-6 space-y-4"
            style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
          >
            <div className="flex justify-between items-center border-b border-zinc-855 pb-2.5">
              <h3 className="text-xs font-semibold text-zinc-450 uppercase tracking-wider flex items-center gap-1.5">
                <History size={14} />
                {t('views.document.detail.versionHistory')}
              </h3>
              {selectedVersions.length === 2 && (
                <Button
                  id="btn-diff-versions"
                  size="sm"
                  onClick={() => setDiffOpen(true)}
                  className="bg-indigo-650 hover:bg-indigo-700 text-white text-[10px] py-1 px-2.5 h-7"
                >
                  {t('views.document.detail.compareVersions', { count: selectedVersions.length })}
                </Button>
              )}
            </div>

            <div className="divide-y divide-zinc-850 text-xs">
              {versions.length === 0 ? (
                <div className="text-center py-6 text-zinc-400">{t('views.document.detail.noVersions')}</div>
              ) : (
                versions.map((ver) => {
                  const isSelected = selectedVersions.includes(ver.id)
                  return (
                    <div
                      key={ver.id}
                      className="py-3 flex items-start justify-between gap-4 group/item hover:bg-zinc-900/10 rounded px-2 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {/* Selector check */}
                        <div
                          onClick={() => handleVersionSelect(ver.id)}
                          className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-indigo-600 border-indigo-500 text-white'
                              : 'border-zinc-700 bg-zinc-900 hover:border-zinc-500'
                          }`}
                        >
                          {isSelected && <Check size={10} />}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-zinc-200 font-mono">V{ver.version}</span>
                            {ver.isCurrent && (
                              <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[8px] font-semibold px-1 rounded">
                                {t('views.document.detail.currentVersion')}
                              </span>
                            )}
                            <span className="text-zinc-550 font-mono">({formatBytes(ver.size)})</span>
                          </div>
                          <p className="text-zinc-400 mt-1 leading-relaxed">
                            {ver.changes || t('views.document.detail.noChanges')}
                          </p>
                          <div className="flex items-center gap-3 mt-1.5 text-[10px] text-zinc-550">
                            <span className="flex items-center gap-1">
                              <User size={10} />
                              {ver.author.name}
                            </span>
                            <span>•</span>
                            <span className="font-mono">{formatDateTime(ver.createdAt)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Version Actions */}
                      <div className="flex items-center gap-2 shrink-0 opacity-0 group-hover/item:opacity-100 transition-opacity">
                        {ver.url && (
                          <a
                            href={ver.url}
                            download
                            className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-zinc-200 transition-colors"
                            title={t('views.document.detail.downloadThisVersion')}
                          >
                            <Download size={12} />
                          </a>
                        )}
                        {!ver.isCurrent && canModify && (
                          <Can permission="document:update" fallback={null}>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRollback(ver.id, ver.version)}
                              disabled={rollbackMutation.isPending}
                              className="text-indigo-400 hover:text-indigo-300 p-1 hover:bg-zinc-800 h-auto"
                            >
                              {t('views.document.detail.rollback')}
                            </Button>
                          </Can>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>


          {/* Annotation & Discussion Sidebar (Google Docs style) */}
          <div className="lg:col-span-4 space-y-6">
            <DocumentRelationsPanel documentId={documentId} canModify={!!canModify} />
            <div
            className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl overflow-hidden"
            style={{ minHeight: '420px', boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
          >
            <AnnotationSidebar
              comments={comments}
              documentId={documentId}
              canModify={!!canModify}
              isMarkdown={isEditableMarkdown}
              preFilledOriginalText={preFilledOriginalText}
              preFilledAnchor={preFilledAnchor}
              onClearPreFill={() => {
                setPreFilledOriginalText('')
                setPreFilledAnchor('')
              }}
              onAddComment={async (content) => {
                try {
                  await addCommentMutation.mutateAsync({ content })
                } catch {
                  toast.error(t('toast.document.publishCommentFailed'))
                }
              }}
              onAddAnnotation={async (data) => {
                try {
                  await addAnnotationMutation.mutateAsync(data)
                } catch {
                  toast.error(t('toast.document.submitAnnotationFailed'))
                }
              }}
              onAccept={async (commentId) => {
                try {
                  await acceptAnnotationMutation.mutateAsync(commentId)
                } catch {
                  toast.error(t('toast.document.acceptAnnotationFailed'))
                }
              }}
              onUndoAccept={async (commentId) => {
                try {
                  await undoAcceptAnnotationMutation.mutateAsync(commentId)
                } catch {
                  toast.error(t('toast.document.undoAcceptFailed'))
                }
              }}
              onDelete={async (commentId) => {
                try {
                  await deleteCommentMutation.mutateAsync(commentId)
                } catch {
                  toast.error(t('toast.document.deleteCommentFailed'))
                }
              }}
              isSubmittingComment={addCommentMutation.isPending}
            />
          </div>
          </div>
        </div>


        {/* Right sidebar info */}
        <div className="lg:col-span-4 space-y-6">
          {/* Document Properties */}
          <div
            className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 space-y-4"
            style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
          >
            <h3 className="text-sm font-semibold text-zinc-200 border-b border-zinc-800 pb-3">{t('views.document.detail.propertiesTitle')}</h3>
            <div className="space-y-3.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">{t('views.document.detail.propType')}</span>
                <span className="text-zinc-200 font-medium flex items-center gap-1.5">
                  <DocumentTypeIcon type={doc.fileType} className="h-3.5 w-3.5" />
                  {doc.fileType}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-zinc-400 shrink-0">{t('views.document.detail.propStatus')}</span>
                {canModify ? (
                  <select
                    aria-label={t('views.document.detail.changeStatus')}
                    value={doc.status}
                    disabled={updateDocMutation.isPending}
                    onChange={handleStatusChange}
                    className="rounded border border-zinc-750 bg-zinc-900 px-2 py-1 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
                  >
                    {DOCUMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {DOCUMENT_STATUS_LABEL[s]}
                      </option>
                    ))}
                  </select>
                ) : (
                  <DocumentStatusBadge status={doc.status} />
                )}
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">{t('views.document.detail.propPriority')}</span>
                <span className="text-zinc-200 font-medium">
                  {doc.priority === 3 ? t('views.document.common.priorityHigh') : doc.priority === 1 ? t('views.document.common.priorityLow') : t('views.document.common.priorityMedium')}
                </span>
              </div>
              <div className="flex justify-between items-center font-mono">
                <span className="text-zinc-400 font-sans">{t('views.document.detail.propSize')}</span>
                <span className="text-zinc-200">{formatBytes(doc.size)}</span>
              </div>
              <div className="flex justify-between items-center font-mono">
                <span className="text-zinc-400 font-sans">{t('views.document.detail.propVersion')}</span>
                <span className="text-zinc-200">V{doc.version}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">{t('views.document.detail.propDownloads')}</span>
                <span className="text-zinc-200 font-mono font-semibold">{doc.downloadCount} {t('views.document.detail.timesUnit')}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">{t('views.document.detail.propViews')}</span>
                <span className="text-zinc-200 font-mono font-semibold">{doc.viewCount} {t('views.document.detail.timesUnit')}</span>
              </div>
              <div className="flex justify-between items-center font-mono">
                <span className="text-zinc-400 font-sans flex items-center gap-1">
                  <Clock size={12} /> {t('views.document.detail.propCreatedAt')}
                </span>
                <span className="text-zinc-300 text-[11px]">{formatDateTime(doc.createdAt)}</span>
              </div>
            </div>
          </div>

          {/* Document Actions Card */}
          {canModify && (
            <div
              className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 space-y-4"
              style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
            >
              <h3 className="text-sm font-semibold text-zinc-200 border-b border-zinc-800 pb-3 flex items-center gap-1.5">
                {t('views.document.detail.actionsTitle')}
              </h3>

              <div className="space-y-3 pt-1">
                {/* Edit document / info */}
                {isEditableMarkdown ? (
                  <Can permission="document:update" fallback={null}>
                    <Button
                      id="btn-edit-doc-detail"
                      onClick={() => setFormOpen(true)}
                      className="w-full bg-zinc-800 hover:bg-zinc-750 text-zinc-200 flex items-center justify-center gap-1.5 text-xs py-2 border border-zinc-750"
                    >
                      <Edit size={14} />
                      {t('views.document.detail.editOnline')}
                    </Button>
                  </Can>
                ) : (
                  <Can permission="document:update" fallback={null}>
                    <Button
                      id="btn-edit-doc-info"
                      onClick={() => setFormOpen(true)}
                      className="w-full bg-zinc-800 hover:bg-zinc-750 text-zinc-200 flex items-center justify-center gap-1.5 text-xs py-2 border border-zinc-750"
                    >
                      <Edit size={14} />
                      {t('views.document.detail.editInfo')}
                    </Button>
                  </Can>
                )}

                {/* Upload New Version (For binary files) */}
                {!isEditableMarkdown && (
                  <Can permission="document:update" fallback={null}>
                    <Button
                      id="btn-upload-new-ver"
                      onClick={() => setUploadOpen(true)}
                      className="w-full bg-zinc-800 hover:bg-zinc-750 text-zinc-200 flex items-center justify-center gap-1.5 text-xs py-2 border border-zinc-750"
                    >
                      <Upload size={14} />
                      {t('views.document.detail.uploadNewVersion')}
                    </Button>
                  </Can>
                )}

                {/* Download Document */}
                {doc.url && (
                  <a href={doc.url} download className="block">
                    <Button
                      id="btn-download-doc-detail"
                      variant="outline"
                      className="w-full bg-transparent border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/10 hover:text-indigo-300 text-xs py-2 flex items-center justify-center gap-1.5"
                    >
                      <Download size={14} />
                      {t('views.document.detail.downloadCurrent')}
                    </Button>
                  </a>
                )}

                {/* Delete Document */}
                <Can permission="document:delete" fallback={null}>
                  <Button
                    id="btn-delete-doc-detail"
                    variant="outline"
                    onClick={handleDocDelete}
                    className="w-full bg-transparent border-red-500/20 text-red-400 hover:bg-red-500/10 hover:text-red-300 text-xs py-2 flex items-center justify-center gap-1.5"
                  >
                    <Trash2 size={14} />
                    {t('views.document.detail.deletePermanently')}
                  </Button>
                </Can>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Version Upload Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-md bg-zinc-950 border border-zinc-800 text-zinc-100">
          <DialogHeader>
            <DialogTitle className="text-zinc-100">{t('views.document.detail.uploadDialogTitle')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleVersionUploadSubmit} className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <Label className="text-zinc-300">{t('views.document.detail.uploadSelectFile')}</Label>
              <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-lg flex items-center justify-between">
                <input
                  type="file"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      setVersionFile(e.target.files[0] || null)
                    }
                  }}
                  className="w-full text-zinc-200 text-xs cursor-pointer focus:outline-none"
                  aria-label={t('views.document.detail.uploadSelectFile')}
                />
              </div>
              {versionFile && (
                <p className="text-[10px] text-zinc-550">
                  {t('views.document.detail.uploadFileSize', { size: formatBytes(versionFile.size) })}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="version-changes" className="text-zinc-300">{t('views.document.detail.uploadChangesLabel')}</Label>
              <textarea
                id="version-changes"
                value={versionChanges}
                onChange={(e) => setVersionChanges(e.target.value)}
                placeholder={t('views.document.detail.uploadChangesPlaceholder')}
                rows={3}
                className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none font-sans"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setUploadOpen(false)}
                className="bg-transparent border-zinc-800 text-zinc-300 hover:bg-zinc-900"
              >
                {t('views.document.common.cancel')}
              </Button>
              <Button
                type="submit"
                disabled={uploadVersionMutation.isPending}
                className="bg-indigo-650 hover:bg-indigo-700 text-white"
              >
                {uploadVersionMutation.isPending ? t('views.document.detail.uploading') : t('views.document.detail.uploadConfirming')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Markdown Form Modal */}
      <DocumentFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        document={doc}
      />

      {/* Version Diff Modal */}
      {selectedVersions.length === 2 && sortedSelectedVersionObjects && (
        <DocumentDiffModal
          open={diffOpen}
          onOpenChange={setDiffOpen}
          documentId={documentId}
          fromVersionName={sortedSelectedVersionObjects.from.version}
          toVersionName={sortedSelectedVersionObjects.to.version}
        />
      )}
      <ConfirmDialog
        open={confirmState.open}
        message={confirmState.message}
        variant={confirmState.variant}
        onConfirm={() => { confirmState.action(); setConfirmState((s) => ({ ...s, open: false })) }}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  )
}

export default DocumentDetail
