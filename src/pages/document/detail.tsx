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
  MessageSquare,
  AlertTriangle,
  Upload,
  Reply,
  Check
} from 'lucide-react'
import MDEditor from '@uiw/react-md-editor'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/useAuthStore'
import { useEffectiveRole } from '@/hooks/useEffectiveRole'
import {
  useDocumentDetail,
  useDocumentVersions,
  useDocumentComments,
  useRollbackVersion,
  useAddComment,
  useDeleteComment,
  useDeleteDocument,
  useUploadDocumentVersion
} from '@/hooks/useDocument'
import { DocumentStatusBadge } from './components/DocumentStatusBadge'
import { DocumentTypeIcon } from './components/DocumentTypeIcon'
import { DocumentFormModal } from './components/DocumentFormModal'
import { DocumentDiffModal } from './components/DocumentDiffModal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
  const documentId = Number(id)
  const navigate = useNavigate()
  
  const { userInfo } = useAuthStore()
  const effectiveRole = useEffectiveRole()

  // API Hooks
  const { data: doc, isLoading: isDocLoading, error: docError } = useDocumentDetail(documentId)
  const { data: versions = [] } = useDocumentVersions(documentId)
  const { data: comments = [] } = useDocumentComments(documentId)
  
  const rollbackMutation = useRollbackVersion(documentId)
  const addCommentMutation = useAddComment(documentId)
  const deleteCommentMutation = useDeleteComment(documentId)
  const deleteDocMutation = useDeleteDocument()
  const uploadVersionMutation = useUploadDocumentVersion(documentId)

  // Modals / Local UI state
  const [formOpen, setFormOpen] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [diffOpen, setDiffOpen] = useState(false)
  
  // Diff selection state
  const [selectedVersions, setSelectedVersions] = useState<number[]>([])
  
  // Comment state
  const [commentText, setCommentText] = useState('')
  const [replyToId, setReplyToId] = useState<number | null>(null)
  const [replyText, setReplyText] = useState('')

  // New Version Upload State
  const [versionFile, setVersionFile] = useState<File | null>(null)
  const [versionChanges, setVersionChanges] = useState('')

  // Role / Perm Check
  const isAuthor = doc?.author.id === userInfo?.id
  const isPmOrAdmin = effectiveRole && ['PROJECT_MANAGER', 'EXECUTIVE', 'SUPER_ADMIN'].includes(effectiveRole)
  const canModify = isAuthor || isPmOrAdmin

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!commentText.trim()) return
    try {
      await addCommentMutation.mutateAsync({ content: commentText.trim() })
      setCommentText('')
    } catch {
      toast.error('发表评论失败')
    }
  }

  const handleReplySubmit = async (parentId: number) => {
    if (!replyText.trim()) return
    try {
      await addCommentMutation.mutateAsync({ content: replyText.trim(), parentId })
      setReplyText('')
      setReplyToId(null)
    } catch {
      toast.error('回复评论失败')
    }
  }

  const handleCommentDelete = async (commentId: number) => {
    if (window.confirm('您确定要删除此评论吗？')) {
      try {
        await deleteCommentMutation.mutateAsync(commentId)
      } catch {
        toast.error('删除评论失败')
      }
    }
  }

  const handleRollback = async (versionId: number, verString: string) => {
    if (window.confirm(`确定要将文档内容回滚到版本 V${verString} 吗？`)) {
      try {
        await rollbackMutation.mutateAsync(versionId)
      } catch {
        toast.error('回滚版本失败')
      }
    }
  }

  const handleDocDelete = async () => {
    if (window.confirm('确定要彻底删除该文档及其所有版本历史吗？')) {
      try {
        await deleteDocMutation.mutateAsync({ id: documentId, projectId: doc?.projectId })
        navigate('/documents')
      } catch {
        toast.error('删除文档失败')
      }
    }
  }

  const handleVersionUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!versionFile) {
      toast.error('请选择需要上传的文件')
      return
    }
    if (!versionChanges.trim()) {
      toast.error('请输入新版本变更说明')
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
      toast.error(err instanceof Error ? err.message : '上传新版本失败')
    }
  }

  const handleVersionSelect = (id: number) => {
    setSelectedVersions((prev) => {
      if (prev.includes(id)) {
        return prev.filter((vId) => vId !== id)
      }
      if (prev.length >= 2) {
        return [prev[1], id]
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
        <h3 className="text-sm font-semibold text-zinc-200 mb-1">加载文档失败</h3>
        <p className="text-xs text-zinc-500 mb-6">该文档记录可能不存在或已被删除。</p>
        <Link to="/documents">
          <Button variant="outline" className="bg-zinc-850 border border-zinc-750 text-zinc-300">
            返回文档中心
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
          返回文档列表
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <DocumentTypeIcon type={doc.fileType} className="h-7 w-7" />
            <div>
              <h1 className="text-xl font-bold text-zinc-100">{doc.name}</h1>
              <div className="flex items-center gap-2 mt-1 flex-wrap text-xs text-zinc-500">
                <span>V{doc.version}</span>
                <span>•</span>
                <span>{doc.projectName || '公共库'}</span>
                <span>•</span>
                <span className="font-mono">{formatDateTime(doc.updatedAt)} 更新</span>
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
            className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-6 space-y-4"
            style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
          >
            <h3 className="text-xs font-semibold text-zinc-450 uppercase tracking-wider border-b border-zinc-855 pb-2.5">
              文档预览
            </h3>

            <div className="pt-2">
              {doc.contentType === 'markdown' ? (
                <div className="prose prose-invert max-w-none font-sans" data-color-mode="dark">
                  <MDEditor.Markdown
                    source={doc.description || '*无内容描述*'}
                    style={{ background: 'transparent', color: '#e4e4e7' }}
                  />
                </div>
              ) : doc.fileType === 'IMAGE' ? (
                <div className="flex justify-center p-4 bg-zinc-950/20 border border-zinc-850 rounded-lg">
                  <img src={doc.url} alt={doc.name} className="max-h-[400px] object-contain rounded" />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-12 bg-zinc-950/20 border border-zinc-850 rounded-lg text-center">
                  <DocumentTypeIcon type={doc.fileType} className="h-12 w-12 mb-3 text-zinc-500" />
                  <p className="text-sm text-zinc-300 font-medium">{doc.name}</p>
                  <p className="text-xs text-zinc-500 mt-1">此文件类型 ({doc.fileType}) 暂不支持在线预览，请下载查看</p>
                  {doc.url && (
                    <a href={doc.url} download className="mt-4">
                      <Button className="bg-indigo-650 hover:bg-indigo-700 text-xs gap-1.5">
                        <Download size={14} />
                        下载文件 ({formatBytes(doc.size)})
                      </Button>
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Versions History Panel */}
          <div
            className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-6 space-y-4"
            style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
          >
            <div className="flex justify-between items-center border-b border-zinc-855 pb-2.5">
              <h3 className="text-xs font-semibold text-zinc-450 uppercase tracking-wider flex items-center gap-1.5">
                <History size={14} />
                版本历史
              </h3>
              {selectedVersions.length === 2 && (
                <Button
                  id="btn-diff-versions"
                  size="xs"
                  onClick={() => setDiffOpen(true)}
                  className="bg-indigo-650 hover:bg-indigo-700 text-white text-[10px] py-1 px-2.5"
                >
                  比对选中版本 ({selectedVersions.length})
                </Button>
              )}
            </div>

            <div className="divide-y divide-zinc-850 text-xs">
              {versions.length === 0 ? (
                <div className="text-center py-6 text-zinc-500">暂无版本历史记录</div>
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
                                当前版本
                              </span>
                            )}
                            <span className="text-zinc-550 font-mono">({formatBytes(ver.size)})</span>
                          </div>
                          <p className="text-zinc-400 mt-1 leading-relaxed">
                            {ver.changes || '无说明说明'}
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
                            title="下载此版本"
                          >
                            <Download size={12} />
                          </a>
                        )}
                        {!ver.isCurrent && canModify && (
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => handleRollback(ver.id, ver.version)}
                            disabled={rollbackMutation.isPending}
                            className="text-indigo-400 hover:text-indigo-300 p-1 hover:bg-zinc-800 h-auto"
                          >
                            回滚
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* Comments Panel */}
          <div
            className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-6 space-y-4"
            style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
          >
            <h3 className="text-xs font-semibold text-zinc-455 uppercase tracking-wider border-b border-zinc-855 pb-2.5 flex items-center gap-1.5">
              <MessageSquare size={14} />
              评论与讨论
            </h3>

            {/* Comment Form */}
            <form onSubmit={handleCommentSubmit} className="flex gap-3">
              <Input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="参与文档讨论，发表您的看法..."
                className="bg-zinc-900 border-zinc-850 text-xs focus-visible:ring-indigo-500"
              />
              <Button
                type="submit"
                disabled={addCommentMutation.isPending || !commentText.trim()}
                className="bg-indigo-650 hover:bg-indigo-700 text-xs shrink-0"
              >
                发表评论
              </Button>
            </form>

            {/* Comments list tree */}
            <div className="space-y-4 pt-2 text-xs">
              {comments.length === 0 ? (
                <div className="text-center py-4 text-zinc-550">暂无评论交流记录</div>
              ) : (
                /* Recursive Comment Item renderer */
                (() => {
                  const renderComment = (comment: DocumentComment, isReply = false) => {
                    const isCommentAuthor = comment.author.id === userInfo?.id
                    return (
                      <div key={comment.id} className={`flex gap-3 items-start ${isReply ? 'ml-9 mt-3 border-l border-zinc-850 pl-3.5' : 'border-b border-zinc-900 pb-3.5'}`}>
                        {/* Avatar */}
                        <div className="w-6 h-6 rounded-full bg-zinc-850 border border-zinc-750 flex items-center justify-center text-[10px] text-zinc-400 font-bold overflow-hidden shrink-0 mt-0.5">
                          {comment.author.avatar ? (
                            <img src={comment.author.avatar} alt={comment.author.name} className="w-full h-full object-cover" />
                          ) : (
                            <User size={12} />
                          )}
                        </div>

                        {/* Content */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-zinc-350">{comment.author.name}</span>
                            <span className="text-[10px] text-zinc-550 font-mono">{formatDateTime(comment.createdAt)}</span>
                          </div>
                          <p className="text-zinc-300 mt-1 leading-relaxed whitespace-pre-wrap">{comment.content}</p>
                          
                          {/* Actions */}
                          <div className="flex items-center gap-3.5 mt-1.5 text-[10px] text-zinc-500">
                            {!isReply && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyToId(replyToId === comment.id ? null : comment.id)
                                  setReplyText('')
                                }}
                                className="flex items-center gap-1 hover:text-zinc-300 transition-colors"
                              >
                                <Reply size={10} />
                                回复
                              </button>
                            )}
                            {(isCommentAuthor || isPmOrAdmin) && (
                              <button
                                type="button"
                                onClick={() => handleCommentDelete(comment.id)}
                                className="flex items-center gap-1 text-red-500/80 hover:text-red-400 transition-colors"
                              >
                                <Trash2 size={10} />
                                删除
                              </button>
                            )}
                          </div>

                          {/* Reply Input Form */}
                          {replyToId === comment.id && (
                            <div className="flex gap-2 mt-3 pl-1">
                              <Input
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder={`回复 ${comment.author.name}...`}
                                className="bg-zinc-900 border-zinc-850 text-[11px] h-8 focus-visible:ring-indigo-500"
                              />
                              <Button
                                size="xs"
                                onClick={() => handleReplySubmit(comment.id)}
                                disabled={addCommentMutation.isPending || !replyText.trim()}
                                className="bg-indigo-650 hover:bg-indigo-700 h-8"
                              >
                                发送
                              </Button>
                              <Button
                                size="xs"
                                variant="ghost"
                                onClick={() => setReplyToId(null)}
                                className="h-8 hover:bg-zinc-800 text-zinc-400"
                              >
                                取消
                              </Button>
                            </div>
                          )}

                          {/* Recursive replies */}
                          {comment.replies && comment.replies.map((reply) => renderComment(reply, true))}
                        </div>
                      </div>
                    )
                  }
                  return comments.map((comment) => renderComment(comment))
                })()
              )}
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
            <h3 className="text-sm font-semibold text-zinc-200 border-b border-zinc-800 pb-3">文档基本属性</h3>
            <div className="space-y-3.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">文档类型</span>
                <span className="text-zinc-200 font-medium flex items-center gap-1.5">
                  <DocumentTypeIcon type={doc.fileType} className="h-3.5 w-3.5" />
                  {doc.fileType}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">优先级</span>
                <span className="text-zinc-200 font-medium">
                  {doc.priority === 3 ? '高' : doc.priority === 1 ? '低' : '中'}
                </span>
              </div>
              <div className="flex justify-between items-center font-mono">
                <span className="text-zinc-500 font-sans">文件大小</span>
                <span className="text-zinc-200">{formatBytes(doc.size)}</span>
              </div>
              <div className="flex justify-between items-center font-mono">
                <span className="text-zinc-500 font-sans">当前版本</span>
                <span className="text-zinc-200">V{doc.version}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">累计下载量</span>
                <span className="text-zinc-200 font-mono font-semibold">{doc.downloadCount} 次</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">浏览量</span>
                <span className="text-zinc-200 font-mono font-semibold">{doc.viewCount} 次</span>
              </div>
              <div className="flex justify-between items-center font-mono">
                <span className="text-zinc-500 font-sans flex items-center gap-1">
                  <Clock size={12} /> 创建时间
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
                协作操作
              </h3>

              <div className="space-y-3 pt-1">
                {/* Edit document (Only for Markdown text) */}
                {doc.contentType === 'markdown' && (
                  <Button
                    id="btn-edit-doc-detail"
                    onClick={() => setFormOpen(true)}
                    className="w-full bg-zinc-800 hover:bg-zinc-750 text-zinc-200 flex items-center justify-center gap-1.5 text-xs py-2 border border-zinc-750"
                  >
                    <Edit size={14} />
                    在线编辑文档
                  </Button>
                )}

                {/* Upload New Version (For binary files) */}
                {doc.contentType !== 'markdown' && (
                  <Button
                    id="btn-upload-new-ver"
                    onClick={() => setUploadOpen(true)}
                    className="w-full bg-zinc-800 hover:bg-zinc-750 text-zinc-200 flex items-center justify-center gap-1.5 text-xs py-2 border border-zinc-750"
                  >
                    <Upload size={14} />
                    上传新版本文件
                  </Button>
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
                      下载当前文件
                    </Button>
                  </a>
                )}

                {/* Delete Document */}
                <Button
                  id="btn-delete-doc-detail"
                  variant="outline"
                  onClick={handleDocDelete}
                  className="w-full bg-transparent border-red-500/20 text-red-400 hover:bg-red-500/10 hover:text-red-300 text-xs py-2 flex items-center justify-center gap-1.5"
                >
                  <Trash2 size={14} />
                  彻底删除该文档
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Version Upload Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-md bg-zinc-950 border border-zinc-800 text-zinc-100">
          <DialogHeader>
            <DialogTitle className="text-zinc-100">上传新版本文件</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleVersionUploadSubmit} className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <Label className="text-zinc-300">选择新文件</Label>
              <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-lg flex items-center justify-between">
                <input
                  type="file"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      setVersionFile(e.target.files[0])
                    }
                  }}
                  className="w-full text-zinc-200 text-xs cursor-pointer focus:outline-none"
                  aria-label="选择新文件"
                />
              </div>
              {versionFile && (
                <p className="text-[10px] text-zinc-550">
                  文件大小: {formatBytes(versionFile.size)}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="version-changes" className="text-zinc-300">新版本变更说明</Label>
              <textarea
                id="version-changes"
                value={versionChanges}
                onChange={(e) => setVersionChanges(e.target.value)}
                placeholder="如: 修复了第3章节中的排版错误，更新了系统架构拓扑图"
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
                取消
              </Button>
              <Button
                type="submit"
                disabled={uploadVersionMutation.isPending}
                className="bg-indigo-650 hover:bg-indigo-700 text-white"
              >
                {uploadVersionMutation.isPending ? '正在上传...' : '确认上传'}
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
    </div>
  )
}

export default DocumentDetail
