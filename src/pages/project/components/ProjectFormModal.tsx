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
      newErrors.name = t('views.project.modals.nameRequired')
    } else if (name.length < 2 || name.length > 100) {
      newErrors.name = t('views.project.modals.nameLengthError')
    } else if (/[<>'"&]/.test(name)) {
      newErrors.name = t('views.project.modals.nameSpecialCharsError')
    }

    // Code validation (only when creating)
    if (!isEdit) {
      if (!code.trim()) {
        newErrors.code = t('views.project.modals.codeRequired')
      } else if (!/^[A-Z0-9_-]+$/.test(code)) {
        newErrors.code = t('views.project.modals.codeFormatError')
      } else if (code.length < 2 || code.length > 50) {
        newErrors.code = t('views.project.modals.codeLengthError')
      } else {
        try {
          const exists = await projectApi.checkProjectCode(code)
          if (exists) {
            newErrors.code = t('views.project.modals.codeExistsError')
          }
        } catch {
          // ignore check failures
        }
      }
    }

    // Description validation
    if (description.length > 500) {
      newErrors.description = t('views.project.modals.descLengthError')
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
            {isEdit ? t('views.project.modals.editTitle') : t('views.project.modals.createTitle')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Project Name */}
          <div className="space-y-1.5">
            <Label htmlFor="project-name" className="text-zinc-300">{t('views.project.modals.nameLabel')}</Label>
            <Input
              id="project-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('views.project.modals.namePlaceholder')}
              className="bg-zinc-900 border-zinc-850 focus-visible:ring-indigo-500"
              maxLength={100}
            />
            {errors.name && <p className="text-xs text-pink-500 font-mono">{errors.name}</p>}
          </div>

          {/* Project Code */}
          <div className="space-y-1.5">
            <Label htmlFor="project-code" className="text-zinc-300">{t('views.project.modals.codeLabel')}</Label>
            <Input
              id="project-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder={t('views.project.modals.codePlaceholder')}
              disabled={isEdit}
              className="bg-zinc-900 border-zinc-850 focus-visible:ring-indigo-500 font-mono uppercase"
              maxLength={50}
            />
            {!isEdit && <p className="text-[10px] text-zinc-400 font-mono">{t('views.project.modals.codeImmutableHint')}</p>}
            {errors.code && <p className="text-xs text-pink-500 font-mono">{errors.code}</p>}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="project-desc" className="text-zinc-300">{t('views.project.modals.descLabel')}</Label>
            <textarea
              id="project-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('views.project.modals.descPlaceholder')}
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
              <Label htmlFor="project-type" className="text-zinc-300">{t('views.project.modals.typeLabel')}</Label>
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
                <option value={ProjectType.WEB}>{t('views.project.modals.typeWeb')}</option>
                <option value={ProjectType.APP}>{t('views.project.modals.typeApp')}</option>
                <option value={ProjectType.SYSTEM}>{t('views.project.modals.typeSystem')}</option>
                <option value={ProjectType.OTHER}>{t('views.project.modals.typeOther')}</option>
              </select>
            </div>

            {/* Project Priority */}
            <div className="space-y-1.5">
              <Label htmlFor="project-priority" className="text-zinc-300">{t('views.project.modals.priorityLabel')}</Label>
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
                <option value={ProjectPriority.LOW}>{t('views.project.modals.priorityLow')}</option>
                <option value={ProjectPriority.MEDIUM}>{t('views.project.modals.priorityMedium')}</option>
                <option value={ProjectPriority.HIGH}>{t('views.project.modals.priorityHigh')}</option>
                <option value={ProjectPriority.URGENT}>{t('views.project.modals.priorityUrgent')}</option>
              </select>
            </div>
          </div>

          {/* Color & Accent */}
          <div className="flex items-center gap-4 py-1">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="project-color" className="text-zinc-300 block">{t('views.project.modals.colorLabel')}</Label>
              <span className="text-xs text-zinc-400 font-mono">{color}</span>
            </div>
            <input
              id="project-color"
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-10 h-10 border-0 bg-transparent cursor-pointer rounded overflow-hidden shrink-0"
              aria-label={t('views.project.modals.colorAriaLabel')}
            />
          </div>

          {/* Date Picker Group */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="start-date" className="text-zinc-300">{t('views.project.modals.startDateLabel')}</Label>
              <input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="end-date" className="text-zinc-300">{t('views.project.modals.endDateLabel')}</Label>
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
              {t('views.project.modals.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              {loading ? t('views.project.modals.submitting') : t('views.project.modals.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
export default ProjectFormModal
