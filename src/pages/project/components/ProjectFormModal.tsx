import React, { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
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
import type { Project, CreateProjectRequest, UpdateProjectRequest } from '@/types/project'
import { ProjectPriority, ProjectType } from '@/types/project'
import { projectApi } from '@/api/modules/project'

interface ProjectFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project?: Project | null
  onSuccess: () => void
  onCreate: (data: CreateProjectRequest) => Promise<unknown>
  onUpdate: (id: number, data: UpdateProjectRequest) => Promise<unknown>
}

export const ProjectFormModal: React.FC<ProjectFormModalProps> = ({
  open,
  onOpenChange,
  project,
  onSuccess,
  onCreate,
  onUpdate
}) => {
  const { t } = useTranslation()
  const isEdit = !!project
  const [loading, setLoading] = useState(false)

  // Form states
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState<ProjectType>(ProjectType.WEB)
  const [priority, setPriority] = useState<ProjectPriority>(ProjectPriority.MEDIUM)
  const [color, setColor] = useState('#6366f1') // Default indigo accent
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Populate form when project changes
  useEffect(() => {
    if (project) {
      setName(project.name || '')
      setCode(project.code || '')
      setDescription(project.description || '')
      setType(project.type || ProjectType.WEB)
      setPriority(project.priority || ProjectPriority.MEDIUM)
      setColor(project.color || '#6366f1')
      setStartDate(project.startDate || '')
      setEndDate(project.endDate || '')
    } else {
      setName('')
      setCode('')
      setDescription('')
      setType(ProjectType.WEB)
      setPriority(ProjectPriority.MEDIUM)
      setColor('#6366f1')
      setStartDate('')
      setEndDate('')
    }
    setErrors({})
  }, [project, open])

  const validate = async (): Promise<boolean> => {
    const newErrors: Record<string, string> = {}

    // Name validation
    if (!name.trim()) {
      newErrors.name = '请输入项目名称'
    } else if (name.length < 2 || name.length > 100) {
      newErrors.name = '项目名称长度在 2-100 个字符之间'
    } else if (/[<>'"&]/.test(name)) {
      newErrors.name = '项目名称不能包含特殊字符 < > \' " &'
    }

    // Code validation (only when creating)
    if (!isEdit) {
      if (!code.trim()) {
        newErrors.code = '请输入项目编码'
      } else if (!/^[A-Z0-9_-]+$/.test(code)) {
        newErrors.code = '编码只能包含大写字母、数字、下划线和连字符'
      } else if (code.length < 2 || code.length > 50) {
        newErrors.code = '项目编码长度在 2-50 个字符之间'
      } else {
        try {
          const exists = await projectApi.checkProjectCode(code)
          if (exists) {
            newErrors.code = '项目编码已存在'
          }
        } catch {
          // ignore check failures
        }
      }
    }

    // Description validation
    if (description.length > 500) {
      newErrors.description = '项目描述不能超过 500 个字符'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const isValid = await validate()
      if (!isValid) {
        setLoading(false)
        return
      }

      const payload = {
        name: name.trim(),
        code: code.trim(),
        description: description.trim() || undefined,
        type,
        priority,
        color,
        startDate: startDate || undefined,
        endDate: endDate || undefined
      }

      if (isEdit && project) {
        await onUpdate(project.id, payload)
        toast.success(t('toast.project.projectUpdated'))
      } else {
        await onCreate(payload)
        toast.success(t('toast.project.projectCreated'))
      }
      onSuccess()
      onOpenChange(false)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.project.operationFailedRetry'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-zinc-950 border border-zinc-800 text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-zinc-100">
            {isEdit ? '编辑项目' : '创建项目'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Project Name */}
          <div className="space-y-1.5">
            <Label htmlFor="project-name" className="text-zinc-300">项目名称</Label>
            <Input
              id="project-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="请输入项目名称"
              className="bg-zinc-900 border-zinc-850 focus-visible:ring-indigo-500"
              maxLength={100}
            />
            {errors.name && <p className="text-xs text-pink-500 font-mono">{errors.name}</p>}
          </div>

          {/* Project Code */}
          <div className="space-y-1.5">
            <Label htmlFor="project-code" className="text-zinc-300">项目编码</Label>
            <Input
              id="project-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="如: PROJ-001"
              disabled={isEdit}
              className="bg-zinc-900 border-zinc-850 focus-visible:ring-indigo-500 font-mono uppercase"
              maxLength={50}
            />
            {!isEdit && <p className="text-[10px] text-zinc-400 font-mono">创建后不可修改，仅允许大写字母、数字、_ 和 -</p>}
            {errors.code && <p className="text-xs text-pink-500 font-mono">{errors.code}</p>}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="project-desc" className="text-zinc-300">项目描述</Label>
            <textarea
              id="project-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="请输入项目描述"
              rows={3}
              maxLength={500}
              className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
            />
            {errors.description && <p className="text-xs text-pink-500 font-mono">{errors.description}</p>}
          </div>

          {/* Select Fields Group */}
          <div className="grid grid-cols-2 gap-4">
            {/* Project Type */}
            <div className="space-y-1.5">
              <Label htmlFor="project-type" className="text-zinc-300">项目类型</Label>
              <select
                id="project-type"
                value={type}
                onChange={(e) => {
                  const val = e.target.value
                  if (val === ProjectType.WEB || val === ProjectType.APP || val === ProjectType.SYSTEM || val === ProjectType.OTHER) {
                    setType(val)
                  }
                }}
                className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value={ProjectType.WEB}>Web项目</option>
                <option value={ProjectType.APP}>移动应用</option>
                <option value={ProjectType.SYSTEM}>系统软件</option>
                <option value={ProjectType.OTHER}>其他</option>
              </select>
            </div>

            {/* Project Priority */}
            <div className="space-y-1.5">
              <Label htmlFor="project-priority" className="text-zinc-300">优先级</Label>
              <select
                id="project-priority"
                value={priority}
                onChange={(e) => {
                  const val = e.target.value
                  if (val === ProjectPriority.LOW || val === ProjectPriority.MEDIUM || val === ProjectPriority.HIGH || val === ProjectPriority.URGENT) {
                    setPriority(val)
                  }
                }}
                className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value={ProjectPriority.LOW}>低优先级</option>
                <option value={ProjectPriority.MEDIUM}>中优先级</option>
                <option value={ProjectPriority.HIGH}>高优先级</option>
                <option value={ProjectPriority.URGENT}>紧急</option>
              </select>
            </div>
          </div>

          {/* Color & Accent */}
          <div className="flex items-center gap-4 py-1">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="project-color" className="text-zinc-300 block">项目主题颜色</Label>
              <span className="text-xs text-zinc-400 font-mono">{color}</span>
            </div>
            <input
              id="project-color"
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-10 h-10 border-0 bg-transparent cursor-pointer rounded overflow-hidden shrink-0"
              aria-label="选择项目主题颜色"
            />
          </div>

          {/* Date Picker Group */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="start-date" className="text-zinc-300">计划开始日期</Label>
              <input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="end-date" className="text-zinc-300">计划结束日期</Label>
              <input
                id="end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
              />
            </div>
          </div>

          <DialogFooter className="pt-4 border-t border-zinc-900 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-zinc-800 hover:bg-zinc-900 text-zinc-300"
            >
              取消
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              {loading ? '保存中...' : '确认'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
export default ProjectFormModal
