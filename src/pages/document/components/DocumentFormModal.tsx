import React, { useState, useEffect } from 'react'
import { toast } from 'sonner'
import MDEditor from '@uiw/react-md-editor'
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
import { useCreateDocument, useUpdateDocument } from '@/hooks/useDocument'
import type { Document } from '@/types/document'

interface DocumentFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId?: number
  folderId?: number
  document?: Document // 如果有此参数，则为编辑模式
  onSuccess?: () => void
}

export const DocumentFormModal: React.FC<DocumentFormModalProps> = ({
  open,
  onOpenChange,
  projectId,
  folderId,
  document,
  onSuccess
}) => {
  const { data: projectsData } = useProjects()
  const projects = React.useMemo(() => projectsData?.list || [], [projectsData])
  
  const createMutation = useCreateDocument(projectId || 0)
  const updateMutation = useUpdateDocument()

  // Form states
  const [selectedProjectId, setSelectedProjectId] = useState<number>(0)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [priority, setPriority] = useState<number>(2) // 1-低, 2-中, 3-高
  const [description, setDescription] = useState('')
  const [isTemplate, setIsTemplate] = useState(false)
  const [changelog, setChangelog] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Detect if it is a binary document (e.g. Word, Excel, PDF, etc.)
  const isBinary = document
    ? !((document.contentType === 'markdown' || document.name.toLowerCase().endsWith('.md')) &&
        !['WORD', 'EXCEL', 'PDF', 'IMAGE', 'VIDEO', 'AUDIO', 'ZIP'].includes(document.fileType))
    : false

  // Populate initial values
  useEffect(() => {
    if (open) {
      if (document) {
        setSelectedProjectId(document.projectId)
        setTitle(document.name)
        setContent(isBinary ? '' : (document.description || ''))
        setTagsInput(document.tags.join(', '))
        setPriority(document.priority || 2)
        setDescription(document.description || '')
        setIsTemplate(!!document.isTemplate)
        setChangelog('')
      } else {
        setSelectedProjectId(projectId || projects[0]?.id || 0)
        setTitle('')
        setContent('')
        setTagsInput('')
        setPriority(2)
        setDescription('')
        setIsTemplate(false)
        setChangelog('')
      }
      setErrors({})
    }
  }, [open, document, projectId, projects, isBinary])

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!selectedProjectId) {
      newErrors.projectId = '请选择项目'
    }
    if (!title.trim()) {
      newErrors.title = '请输入文档标题'
    } else if (title.length < 2 || title.length > 100) {
      newErrors.title = '文档标题长度在 2-100 个字符之间'
    }

    if (!isBinary) {
      if (!content.trim()) {
        newErrors.content = '请输入文档内容'
      }

      // 编辑模式下如果内容发生变更，校验变更说明
      if (document) {
        const isContentChanged = content.trim() !== (document.description || '').trim()
        if (isContentChanged && !changelog.trim()) {
          newErrors.changelog = '文档内容已修改，请输入变更说明 (changelog)'
        }
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    try {
      if (document) {
        // 编辑模式
        await updateMutation.mutateAsync({
          id: document.id,
          data: {
            title: title.trim(),
            content: isBinary ? undefined : content.trim(),
            contentType: isBinary ? document.contentType : 'markdown',
            summary: description.trim() || undefined,
            tags,
            priority,
            isTemplate,
            changelog: isBinary ? undefined : (changelog.trim() || undefined),
          }
        })
      } else {
        // 新建模式
        await createMutation.mutateAsync({
          projectId: selectedProjectId,
          folderId: folderId || undefined,
          title: title.trim(),
          content: content.trim(),
          contentType: 'markdown',
          summary: description.trim() || undefined,
          type: 'markdown',
          tags,
          priority,
          isTemplate,
        })
      }

      if (onSuccess) {
        onSuccess()
      }
      onOpenChange(false)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : '保存文档失败')
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl bg-zinc-950 border border-zinc-800 text-zinc-100 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-zinc-100">
            {document ? (isBinary ? '编辑文档信息' : '编辑 Markdown 文档') : '创建 Markdown 文档'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            {/* Project Selection */}
            <div className="space-y-1.5">
              <Label htmlFor="doc-project-id" className="text-zinc-300">关联项目</Label>
              <select
                id="doc-project-id"
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(Number(e.target.value))}
                disabled={!!projectId || !!document}
                className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                <option value={0} disabled>请选择项目</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              {errors.projectId && <p className="text-xs text-pink-500 font-mono">{errors.projectId}</p>}
            </div>

            {/* Document Title */}
            <div className="space-y-1.5">
              <Label htmlFor="doc-title" className="text-zinc-300">文档标题</Label>
              <Input
                id="doc-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="如: 系统架构设计说明书"
                className="bg-zinc-900 border-zinc-850 focus-visible:ring-indigo-500"
                maxLength={100}
              />
              {errors.title && <p className="text-xs text-pink-500 font-mono">{errors.title}</p>}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            {/* Priority */}
            <div className="space-y-1.5">
              <Label htmlFor="doc-priority" className="text-zinc-300">优先级</Label>
              <select
                id="doc-priority"
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
                className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value={1}>低</option>
                <option value={2}>中</option>
                <option value={3}>高</option>
              </select>
            </div>

            {/* Tags */}
            <div className="space-y-1.5 col-span-2">
              <Label htmlFor="doc-tags" className="text-zinc-300">标签 (逗号分隔)</Label>
              <Input
                id="doc-tags"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="如: 架构, 核心, V1.0"
                className="bg-zinc-900 border-zinc-850 focus-visible:ring-indigo-500"
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="doc-desc" className="text-zinc-300">简短说明 (可选)</Label>
            <Input
              id="doc-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="请输入对此文档的简短摘要或说明..."
              className="bg-zinc-900 border-zinc-850 focus-visible:ring-indigo-500"
            />
          </div>

          {/* Changelog (编辑模式且内容修改时必填) */}
          {document && !isBinary && (
            <div className="space-y-1.5">
              <Label htmlFor="doc-changelog" className="text-zinc-300 font-semibold">变更说明 (内容修改时必填)</Label>
              <Input
                id="doc-changelog"
                value={changelog}
                onChange={(e) => setChangelog(e.target.value)}
                placeholder="如: 修复了第3章节中的排版错误，更新了架构说明"
                className="bg-zinc-900 border-zinc-850 focus-visible:ring-indigo-500"
              />
              {errors.changelog && <p className="text-xs text-pink-500 font-mono">{errors.changelog}</p>}
            </div>
          )}

          {/* Markdown Editor */}
          {!isBinary && (
            <div className="space-y-1.5" data-color-mode="dark">
              <Label className="text-zinc-300">文档内容 (支持 Markdown 语法)</Label>
              <div className="border border-zinc-850 rounded-md overflow-hidden bg-zinc-900">
                <MDEditor
                  value={content}
                  onChange={(val) => setContent(val || '')}
                  preview="edit"
                  height={350}
                />
              </div>
              {errors.content && <p className="text-xs text-pink-500 font-mono">{errors.content}</p>}
            </div>
          )}

          {/* Options */}
          {!isBinary && (
            <div className="flex items-center space-x-2 py-1">
              <input
                type="checkbox"
                id="doc-is-template"
                checked={isTemplate}
                onChange={(e) => setIsTemplate(e.target.checked)}
                className="rounded border-zinc-800 bg-zinc-900 text-indigo-600 focus:ring-indigo-500"
              />
              <Label htmlFor="doc-is-template" className="text-zinc-300 select-none cursor-pointer">
                设为公共文档模板 (其他成员创建时可复用格式)
              </Label>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="bg-transparent border-zinc-800 text-zinc-300 hover:bg-zinc-900"
            >
              取消
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-indigo-650 hover:bg-indigo-700 text-white transition-colors"
            >
              {isPending ? '保存中...' : '保存文档'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
