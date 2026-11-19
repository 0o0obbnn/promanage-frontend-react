import React, { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { Upload, File, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useProjects } from '@/hooks/useProject'
import { useUploadDocument } from '@/hooks/useDocument'
import { resumableUpload, CHUNK_SIZE } from '@/lib/resumableUpload'
import { useTranslation } from 'react-i18next'

interface DocumentUploadModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId?: number
  folderId?: number
  onSuccess?: () => void
}

export const DocumentUploadModal: React.FC<DocumentUploadModalProps> = ({
  open,
  onOpenChange,
  projectId,
  folderId,
  onSuccess
}) => {
  const { data: projectsData } = useProjects()
  const projects = React.useMemo(() => projectsData?.list || [], [projectsData])
  const uploadMutation = useUploadDocument()
  const { t } = useTranslation()

  // Form states
  const [selectedProjectId, setSelectedProjectId] = useState<number>(0)
  const [file, setFile] = useState<File | null>(null)
  const [tagsInput, setTagsInput] = useState('')
  const [priority, setPriority] = useState<number>(2)
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  // 分片断点续传状态（大文件 >5MB 自动启用）
  const [resumablePercent, setResumablePercent] = useState<number | null>(null)
  const [resumeSessionId, setResumeSessionId] = useState<string | null>(null)
  const [resumableUploading, setResumableUploading] = useState(false)

  // Populate initial states
  useEffect(() => {
    if (open) {
      setSelectedProjectId(projectId || projects[0]?.id || 0)
      setFile(null)
      setTagsInput('')
      setPriority(2)
      setDescription('')
      setErrors({})
      setResumablePercent(null)
      setResumeSessionId(null)
      setResumableUploading(false)
    }
  }, [open, projectId, projects])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0] || null)
      setErrors((prev) => ({ ...prev, file: '' }))
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!selectedProjectId) {
      newErrors.projectId = t('views.document.upload.errProjectId')
    }
    if (!file) {
      newErrors.file = t('views.document.upload.errFile')
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate() || !file) return

    // 大文件：走分片断点续传通路（失败可从已传分片恢复）
    if (file.size > CHUNK_SIZE) {
      setResumableUploading(true)
      try {
        await resumableUpload({
          file,
          projectId: selectedProjectId,
          title: file.name,
          description: description.trim() || undefined,
          folderId,
          existingSessionId: resumeSessionId ?? undefined,
          onProgress: (percent) => setResumablePercent(percent),
          onSessionStarted: (sessionId) => setResumeSessionId(sessionId),
        })
        setResumeSessionId(null)
        setResumablePercent(null)
        setResumableUploading(false)
        toast.success(t('views.document.upload.uploadSuccess'))
        if (onSuccess) {
          onSuccess()
        }
        onOpenChange(false)
      } catch (err: unknown) {
        setResumableUploading(false)
        toast.error(
          resumeSessionId
            ? t('views.document.upload.resumableRetryHint', { error: err instanceof Error ? err.message : String(err) })
            : (err instanceof Error ? err.message : t('views.document.upload.uploadFailed')),
        )
      }
      return
    }

    const formData = new FormData()
    formData.append('file', file)
    formData.append('projectId', String(selectedProjectId))
    if (folderId) {
      formData.append('folderId', String(folderId))
    }
    if (description.trim()) {
      formData.append('description', description.trim())
    }
    if (tagsInput.trim()) {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
      formData.append('tags', tags.join(','))
    }
    formData.append('priority', String(priority))

    try {
      await uploadMutation.mutateAsync(formData)
      if (onSuccess) {
        onSuccess()
      }
      onOpenChange(false)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('views.document.upload.uploadFailed'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-zinc-950 border border-zinc-800 text-zinc-100 max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-zinc-100">{t('views.document.upload.title')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Project Selection */}
          <div className="space-y-1.5">
            <Label htmlFor="upload-project-id" className="text-zinc-300">{t('views.document.upload.project')}</Label>
            <select
              id="upload-project-id"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(Number(e.target.value))}
              disabled={!!projectId}
              className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              <option value={0} disabled>{t('views.document.upload.selectProject')}</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            {errors.projectId && <p className="text-xs text-pink-500 font-mono">{errors.projectId}</p>}
          </div>

          {/* File Picker */}
          <div className="space-y-1.5">
            <Label className="text-zinc-300">{t('views.document.upload.selectFile')}</Label>
            {!file ? (
              <div className="border border-dashed border-zinc-800 hover:border-zinc-700 bg-zinc-900/30 rounded-lg p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors relative">
                <input
                  type="file"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  aria-label={t('views.document.upload.selectFile')}
                />
                <Upload className="h-10 w-10 text-zinc-400 mb-2" />
                <span className="text-sm font-medium text-zinc-300">{t('views.document.upload.dropHint')}</span>
                <span className="text-xs text-zinc-400 mt-1">{t('views.document.upload.dropSubHint')}</span>
              </div>
            ) : (
              <div className="border border-zinc-850 bg-zinc-900/50 rounded-lg p-4 flex items-center justify-between">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="p-2 bg-zinc-800/80 rounded">
                    <File className="h-6 w-6 text-indigo-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-200 truncate">{file.name}</p>
                    <p className="text-xs text-zinc-400">{formatFileSize(file.size)}</p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setFile(null)}
                  className="text-zinc-400 hover:text-zinc-300 hover:bg-zinc-800"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}
            {errors.file && <p className="text-xs text-pink-500 font-mono">{errors.file}</p>}
            {file && file.size > CHUNK_SIZE && (
              <p className="text-xs text-zinc-400 mt-1">{t('views.document.upload.resumableHint')}</p>
            )}
            {resumablePercent !== null && (
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-indigo-500 transition-all"
                    style={{ width: `${Math.min(100, resumablePercent)}%` }}
                  />
                </div>
                <p className="text-xs text-zinc-400 text-right">{Math.round(resumablePercent)}%</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4">
            {/* Priority */}
            <div className="space-y-1.5">
              <Label htmlFor="upload-priority" className="text-zinc-300">{t('views.document.upload.priority')}</Label>
              <select
                id="upload-priority"
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
                className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value={1}>{t('views.document.upload.priorityLow')}</option>
                <option value={2}>{t('views.document.upload.priorityMedium')}</option>
                <option value={3}>{t('views.document.upload.priorityHigh')}</option>
              </select>
            </div>

            {/* Tags */}
            <div className="space-y-1.5 col-span-2">
              <Label htmlFor="upload-tags" className="text-zinc-300">{t('views.document.upload.tagsLabel')}</Label>
              <Input
                id="upload-tags"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder={t('views.document.upload.tagsPlaceholder')}
                className="bg-zinc-900 border-zinc-850 focus-visible:ring-indigo-500"
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="upload-desc" className="text-zinc-300">{t('views.document.upload.descLabel')}</Label>
            <textarea
              id="upload-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('views.document.upload.descPlaceholder')}
              rows={3}
              className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none font-sans"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="bg-transparent border-zinc-800 text-zinc-300 hover:bg-zinc-900"
            >
              {t('views.document.common.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={uploadMutation.isPending || resumableUploading}
              className="bg-indigo-650 hover:bg-indigo-700 text-white transition-colors"
            >
              {resumableUploading
                ? t('views.document.upload.uploading')
                : resumeSessionId
                  ? t('views.document.upload.resume')
                  : (uploadMutation.isPending ? t('views.document.upload.uploading') : t('views.document.upload.confirming'))}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
