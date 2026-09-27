import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileText,
  Search,
  User,
  Plus,
  Upload,
  LayoutGrid,
  List,
  Download,
  Trash2,
  ExternalLink
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  useDocumentList,
  useDocumentStats,
  useFolderTree,
  useDeleteDocument
} from '@/hooks/useDocument'
import { useProjects } from '@/hooks/useProject'
import { DocumentStatusBadge } from './components/DocumentStatusBadge'
import { DocumentTypeIcon } from './components/DocumentTypeIcon'
import { DocumentFormModal } from './components/DocumentFormModal'
import { DocumentUploadModal } from './components/DocumentUploadModal'
import { FolderTree } from './components/FolderTree'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { Can } from '@/components/common/Can'
import { Pagination } from '@/components/common/Pagination'
import { usePagination } from '@/lib/pagination'
import type { FileType, DocumentStatus } from '@/types/document'
import { format } from 'date-fns'
import { useTranslation } from 'react-i18next'

interface ConfirmState {
  open: boolean
  message: string
  action: () => void
  variant?: 'danger' | 'default'
}

export const DocumentCenter = () => {
  const navigate = useNavigate()
  const { t } = useTranslation()

  // Filter & UI states
  const [selectedStatus, setSelectedStatus] = useState<DocumentStatus | 'ALL'>('ALL')
  const [selectedType, setSelectedType] = useState<FileType | 'ALL'>('ALL')
  const [selectedProjectId, setSelectedProjectId] = useState<number | 'ALL'>('ALL')
  const [selectedFolder, setSelectedFolder] = useState<number | 'all'>('all')
  const [searchKeyword, setSearchKeyword] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  
  // Modals state
  const [formOpen, setFormOpen] = useState(false)
  const [confirmState, setConfirmState] = useState<ConfirmState>({ open: false, message: '', action: () => {} })
  const [uploadOpen, setUploadOpen] = useState(false)

  // Pagination
  const { page, pageSize, setPage } = usePagination(12)

  // API Queries
  const queryParams = {
    page,
    pageSize,
    status: selectedStatus === 'ALL' ? undefined : selectedStatus,
    fileType: selectedType === 'ALL' ? undefined : selectedType,
    projectId: selectedProjectId === 'ALL' ? undefined : selectedProjectId,
    folderId: selectedFolder === 'all' ? undefined : selectedFolder,
    keyword: searchKeyword.trim() || undefined,
  }

  const { data: documentPage, isLoading: isListLoading } = useDocumentList(queryParams)
  const { data: stats } = useDocumentStats(selectedProjectId === 'ALL' ? undefined : selectedProjectId)
  const { data: folders = [], isLoading: isFoldersLoading } = useFolderTree(
    selectedProjectId === 'ALL' ? undefined : selectedProjectId
  )
  const { data: projectsData } = useProjects()
  const deleteMutation = useDeleteDocument()

  const projects = useMemo(() => projectsData?.list || [], [projectsData])

  const handleDocumentClick = (id: number) => {
    navigate(`/documents/${id}`)
  }

  const handleDelete = (e: React.MouseEvent, id: number, projId?: number) => {
    e.stopPropagation()
    setConfirmState({
      open: true,
      message: t('views.document.list.confirmDelete'),
      action: () => { void deleteMutation.mutateAsync({ id, projectId: projId }) },
      variant: 'danger',
    })
  }

  const formatDateTime = (dateStr: string) => {
    if (!dateStr) return '-'
    try {
      return format(new Date(dateStr), 'yyyy-MM-dd HH:mm')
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

  const pdfCount = useMemo(() => {
    if (!stats?.fileTypeDistribution) return 0
    const pdfItem = stats.fileTypeDistribution.find((d) => d.type === 'PDF')
    return pdfItem ? pdfItem.count : 0
  }, [stats])

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100 flex items-center gap-2.5">
            <FileText size={24} className="text-indigo-400" />
            {t('views.document.list.title')}
          </h1>
          <p className="text-xs text-zinc-455 mt-1">{t('views.document.list.subtitle')}</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-4 flex flex-col justify-between" style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.03)' }}>
          <span className="text-xs font-semibold text-zinc-400">{t('views.document.list.statTotal')}</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold font-mono tracking-tight text-zinc-100">{stats?.totalCount ?? 0}</span>
            <span className="text-[10px] text-zinc-400">{t('views.document.list.statTotalUnit')}</span>
          </div>
        </div>

        <div className="bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-4 flex flex-col justify-between" style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.03)' }}>
          <span className="text-xs font-semibold text-zinc-400">{t('views.document.list.statSize')}</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold font-mono tracking-tight text-indigo-400">
              {formatBytes(stats?.totalSize ?? 0).split(' ')[0]}
            </span>
            <span className="text-[10px] text-zinc-400">
              {formatBytes(stats?.totalSize ?? 0).split(' ')[1] || 'KB'}
            </span>
          </div>
        </div>

        <div className="bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-4 flex flex-col justify-between" style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.03)' }}>
          <span className="text-xs font-semibold text-zinc-400">{t('views.document.list.statPdf')}</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold font-mono tracking-tight text-cyan-400">{pdfCount}</span>
            <span className="text-[10px] text-zinc-400">{t('views.document.list.statPdfUnit')}</span>
          </div>
        </div>

        <div className="bg-zinc-900/40 border border-zinc-800/80 rounded-xl p-4 flex flex-col justify-between" style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.03)' }}>
          <span className="text-xs font-semibold text-zinc-400">{t('views.document.list.statRecent')}</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold font-mono tracking-tight text-emerald-400">
              {stats?.recentUploads?.length ?? 0}
            </span>
            <span className="text-[10px] text-zinc-400">{t('views.document.list.statRecentUnit')}</span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-zinc-900/20 border border-zinc-850 p-4 rounded-xl">
        <div className="flex flex-wrap items-center gap-4 flex-1">
          {/* Keyword Search */}
          <div className="relative w-full md:w-60">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder={t('views.document.list.searchPlaceholder')}
              className="pl-9 bg-zinc-900 border-zinc-850 focus-visible:ring-indigo-500"
            />
          </div>

          {/* Project filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400">{t('views.document.list.filterProject')}</span>
            <select
              value={selectedProjectId}
              onChange={(e) => {
                const val = e.target.value
                setSelectedProjectId(val === 'ALL' ? 'ALL' : Number(val))
                setSelectedFolder('all') // reset folder filter on project change
              }}
              className="rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="ALL">{t('views.document.list.allProjects')}</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Type filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400">{t('views.document.list.filterType')}</span>
            <select
              value={selectedType}
              onChange={(e) => {
                const val = e.target.value
                if (val === 'ALL' || val === 'PDF' || val === 'WORD' || val === 'EXCEL' || val === 'PPT' || val === 'IMAGE' || val === 'VIDEO' || val === 'AUDIO' || val === 'ZIP' || val === 'OTHER') {
                  setSelectedType(val)
                }
              }}
              className="rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="ALL">{t('views.document.list.allTypes')}</option>
              <option value="PDF">{t('views.document.list.typePdf')}</option>
              <option value="WORD">{t('views.document.list.typeWord')}</option>
              <option value="EXCEL">{t('views.document.list.typeExcel')}</option>
              <option value="PPT">{t('views.document.list.typePpt')}</option>
              <option value="IMAGE">{t('views.document.list.typeImage')}</option>
              <option value="VIDEO">{t('views.document.list.typeVideo')}</option>
              <option value="AUDIO">{t('views.document.list.typeAudio')}</option>
              <option value="ZIP">{t('views.document.list.typeZip')}</option>
              <option value="OTHER">{t('views.document.list.typeOther')}</option>
            </select>
          </div>

          {/* Status filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400">{t('views.document.list.filterStatus')}</span>
            <select
              value={selectedStatus}
              onChange={(e) => {
                const val = e.target.value
                if (val === 'ALL' || val === 'DRAFT' || val === 'UNDER_REVIEW' || val === 'PUBLISHED' || val === 'ARCHIVED' || val === 'APPROVED' || val === 'DEPRECATED') {
                  setSelectedStatus(val)
                }
              }}
              className="rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="ALL">{t('views.document.list.allStatuses')}</option>
              <option value="DRAFT">{t('views.document.list.statusDraft')}</option>
              <option value="UNDER_REVIEW">{t('views.document.list.statusReview')}</option>
              <option value="APPROVED">{t('views.document.list.statusApproved')}</option>
              <option value="PUBLISHED">{t('views.document.list.statusPublished')}</option>
              <option value="ARCHIVED">{t('views.document.list.statusArchived')}</option>
              <option value="DEPRECATED">{t('views.document.list.statusDeprecated')}</option>
            </select>
          </div>
        </div>

        {/* Buttons & View Switch */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="border border-zinc-800 rounded-md p-0.5 flex bg-zinc-900/50">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setViewMode('grid')}
              className={`h-7 w-7 rounded-sm p-0 ${
                viewMode === 'grid' ? 'bg-zinc-800 text-indigo-400' : 'text-zinc-400 hover:text-zinc-300'
              }`}
              title={t('views.document.list.viewGrid')}
            >
              <LayoutGrid size={15} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setViewMode('list')}
              className={`h-7 w-7 rounded-sm p-0 ${
                viewMode === 'list' ? 'bg-zinc-800 text-indigo-400' : 'text-zinc-400 hover:text-zinc-300'
              }`}
              title={t('views.document.list.viewList')}
            >
              <List size={15} />
            </Button>
          </div>

          <Can permission="document:create" fallback={null}>
            <Button
              id="btn-upload-doc"
              variant="outline"
              onClick={() => setUploadOpen(true)}
              className="border-zinc-800 bg-transparent text-zinc-300 hover:bg-zinc-900 hover:text-white gap-1.5"
            >
              <Upload size={14} />
              {t('views.document.list.btnUpload')}
            </Button>
          </Can>

          <Can permission="document:create" fallback={null}>
            <Button
              id="btn-new-doc"
              onClick={() => setFormOpen(true)}
              className="bg-indigo-650 hover:bg-indigo-700 text-white gap-1.5"
            >
              <Plus size={16} />
              {t('views.document.list.btnNewMd')}
            </Button>
          </Can>
        </div>
      </div>

      {/* Content Area: folder sidebar + document list */}
      <div className="flex gap-4">
        <FolderTree
          folders={folders}
          selectedFolder={selectedFolder}
          onSelect={setSelectedFolder}
          loading={isFoldersLoading}
        />
        <div className="flex-1 min-w-0">
      {/* Content Area */}
      {isListLoading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-550" />
        </div>
      ) : !documentPage || documentPage.list.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-zinc-900/10 border border-dashed border-zinc-800 rounded-xl">
          <FileText size={48} className="text-zinc-650 mb-4 animate-pulse" />
          <h3 className="text-sm font-semibold text-zinc-350 mb-1">{t('views.document.list.emptyTitle')}</h3>
          <p className="text-xs text-zinc-400 mb-6 max-w-sm text-center leading-relaxed">
            {t('views.document.list.emptyDesc')}
          </p>
          <div className="flex gap-4">
            <Can permission="document:create" fallback={null}>
              <Button
                onClick={() => setUploadOpen(true)}
                className="bg-zinc-850 border border-zinc-750 text-zinc-350 hover:bg-zinc-800 transition-colors"
              >
                {t('views.document.list.btnUpload')}
              </Button>
            </Can>
            <Can permission="document:create" fallback={null}>
              <Button
                onClick={() => setFormOpen(true)}
                className="bg-indigo-650 hover:bg-indigo-700 text-white transition-colors"
              >
                {t('views.document.list.btnNewMd')}
              </Button>
            </Can>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {documentPage.list.map((doc) => (
            <div
              key={doc.id}
              onClick={() => handleDocumentClick(doc.id)}
              className="group relative flex flex-col justify-between p-5 bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 hover:border-zinc-700/80 rounded-xl cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/30 overflow-hidden"
              style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
            >
              {/* Visual hover link */}
              <span className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-1 group-hover:translate-y-0 text-indigo-400">
                <ExternalLink size={13} />
              </span>

              <div>
                <div className="flex justify-between items-start gap-2 mb-3">
                  <div className="p-2 bg-zinc-800/50 rounded-lg">
                    <DocumentTypeIcon type={doc.fileType} />
                  </div>
                  <DocumentStatusBadge status={doc.status} className="shrink-0" />
                </div>

                <h3 className="text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors line-clamp-1 mb-1.5">
                  {doc.name}
                </h3>
                <p className="text-xs text-zinc-450 line-clamp-2 leading-relaxed mb-4 min-h-[32px] font-sans">
                  {doc.description || t('views.document.common.noDescription')}
                </p>

                {/* Tags */}
                {doc.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-4 max-h-[20px] overflow-hidden">
                    {doc.tags.slice(0, 3).map((tag, idx) => (
                      <span key={idx} className="text-[9px] bg-zinc-800/30 text-zinc-400 px-1.5 py-0.5 rounded border border-zinc-850 font-sans">
                        {tag}
                      </span>
                    ))}
                    {doc.tags.length > 3 && (
                      <span className="text-[9px] text-zinc-550 px-1">+{doc.tags.length - 3}</span>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                <div className="min-w-0 pr-2">
                  <p className="text-[9px] text-zinc-400 font-mono">
                    {t('views.document.list.cardSize')}: {formatBytes(doc.size)} | V{doc.version}
                  </p>
                  <p className="text-[9px] text-zinc-550 font-mono mt-0.5">
                    {formatDateTime(doc.updatedAt)}
                  </p>
                </div>
                
                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  <div className="w-5 h-5 rounded-full bg-zinc-850 border border-zinc-750 flex items-center justify-center text-[10px] text-zinc-400 font-bold overflow-hidden shrink-0">
                    {doc.author.avatar ? (
                      <img src={doc.author.avatar} alt={doc.author.name} className="w-full h-full object-cover" />
                    ) : (
                      <User size={10} />
                    )}
                  </div>
                  <span className="text-[10px] text-zinc-450 truncate max-w-[80px]" title={doc.author.name}>
                    {doc.author.name}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* LIST VIEW */
        <div className="border border-zinc-800/80 rounded-xl bg-zinc-900/10 backdrop-blur-md overflow-hidden" style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.03)' }}>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-zinc-850 bg-zinc-900/60 text-xs font-semibold text-zinc-400 select-none">
                  <th className="py-3 px-4 w-12"></th>
                  <th className="py-3 px-4">{t('views.document.list.colName')}</th>
                  <th className="py-3 px-4 w-32">{t('views.document.list.colStatus')}</th>
                  <th className="py-3 px-4 w-28 font-mono">{t('views.document.list.colSize')}</th>
                  <th className="py-3 px-4 w-24 font-mono">{t('views.document.list.colVersion')}</th>
                  <th className="py-3 px-4 w-32">{t('views.document.list.colUpdater')}</th>
                  <th className="py-3 px-4 w-40 font-mono">{t('views.document.list.colUpdatedAt')}</th>
                  <th className="py-3 px-4 w-24 text-right">{t('views.document.list.colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850 text-sm text-zinc-300">
                {documentPage.list.map((doc) => (
                  <tr
                    key={doc.id}
                    onClick={() => handleDocumentClick(doc.id)}
                    className="hover:bg-zinc-900/40 cursor-pointer group transition-colors"
                  >
                    <td className="py-3 px-4 text-center">
                      <DocumentTypeIcon type={doc.fileType} className="h-5 w-5 mx-auto" />
                    </td>
                    <td className="py-3 px-4 font-medium text-zinc-200 group-hover:text-white transition-colors">
                      <div className="flex flex-col">
                        <span>{doc.name}</span>
                        {doc.tags.length > 0 && (
                          <div className="flex gap-1.5 mt-1">
                            {doc.tags.slice(0, 3).map((tag, idx) => (
                              <span key={idx} className="text-[8px] bg-zinc-900 text-zinc-400 px-1 py-0.2 rounded border border-zinc-800">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <DocumentStatusBadge status={doc.status} />
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-400">
                      {formatBytes(doc.size)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-400">
                      V{doc.version}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <div className="w-4 h-4 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[8px] text-zinc-400 font-bold overflow-hidden shrink-0">
                          {doc.author.avatar ? (
                            <img src={doc.author.avatar} alt={doc.author.name} className="w-full h-full object-cover" />
                          ) : (
                            <User size={8} />
                          )}
                        </div>
                        <span className="text-xs text-zinc-450 truncate max-w-[80px]" title={doc.author.name}>
                          {doc.author.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-400">
                      {formatDateTime(doc.updatedAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {doc.url && (
                          <a
                            href={doc.url}
                            download
                            onClick={(e) => e.stopPropagation()}
                            className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-zinc-200 transition-colors"
                            title={t('views.document.list.downloadFile')}
                          >
                            <Download size={14} />
                          </a>
                        )}
                        <Can permission="document:delete" fallback={null}>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => handleDelete(e, doc.id, doc.projectId)}
                            className="h-6 w-6 p-0 hover:bg-zinc-800 text-zinc-400 hover:text-pink-400 transition-colors"
                            title={t('views.document.list.deleteDocument')}
                          >
                            <Trash2 size={14} />
                          </Button>
                        </Can>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
        </div>
      </div>

      <Pagination
        total={documentPage?.total || 0}
        page={page}
        pageSize={pageSize}
        totalPages={documentPage?.totalPages}
        onPrev={() => setPage(page - 1)}
        onNext={() => setPage(page + 1)}
      />

      {/* Forms & Modals */}
      <DocumentFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        projectId={selectedProjectId === 'ALL' ? undefined : selectedProjectId}
      />
      
      <DocumentUploadModal
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        projectId={selectedProjectId === 'ALL' ? undefined : selectedProjectId}
      />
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

export default DocumentCenter
