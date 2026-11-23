import React, { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import {
  Archive,
  Trash2,
  Calendar,
  ShieldAlert,
  Check,
  User
} from 'lucide-react'

import { Project, ProjectPriority, ProjectType, ProjectStatus } from '@/types/project'
import { useUpdateProject } from '@/hooks/useProject'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { cn } from '@/utils/cn'

export interface ProjectSettingsPanelProps {
  /** 项目详情数据 */
  project: Project
  /** 是否拥有管理权限 */
  canManage: boolean
  /** 归档项目回调 */
  onArchive: () => Promise<void>
  /** 恢复项目回调 */
  onRestore: () => Promise<void>
  /** 永久删除项目回调 */
  onDelete: () => Promise<void>
}

const COLOR_PRESETS = [
  '#6366f1',
  '#06b6d4',
  '#10b981',
  '#f59e0b',
  '#f43f5e',
  '#8b5cf6',
  '#ef4444',
  '#71717a'
]

export const ProjectSettingsPanel: React.FC<ProjectSettingsPanelProps> = ({
  project,
  canManage,
  onArchive,
  onRestore,
  onDelete
}) => {
  const { t } = useTranslation()
  const updateMutation = useUpdateProject(project.id)

  // Form states
  const [name, setName] = useState(project.name || '')
  const [description, setDescription] = useState(project.description || '')
  const [type, setType] = useState<ProjectType>(project.type || ProjectType.WEB)
  const [priority, setPriority] = useState<ProjectPriority>(project.priority || ProjectPriority.MEDIUM)
  const [color, setColor] = useState(project.color || '#6366f1')
  const [startDate, setStartDate] = useState(project.startDate ? project.startDate.split('T')[0] ?? '' : '')
  const [endDate, setEndDate] = useState(project.endDate ? project.endDate.split('T')[0] ?? '' : '')

  // UI States
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [confirmCode, setConfirmCode] = useState('')
  const [deleteLoading, setDeleteLoading] = useState(false)

  // Reset/populate form when project changes
  useEffect(() => {
    setName(project.name || '')
    setDescription(project.description || '')
    setType(project.type || ProjectType.WEB)
    setPriority(project.priority || ProjectPriority.MEDIUM)
    setColor(project.color || '#6366f1')
    setStartDate(project.startDate ? project.startDate.split('T')[0] ?? '' : '')
    setEndDate(project.endDate ? project.endDate.split('T')[0] ?? '' : '')
    setErrors({})
  }, [project])

  const handleNameChange = (val: string) => {
    setName(val)
    if (!val.trim()) {
      setErrors(prev => ({ ...prev, name: t('views.project.settings.nameRequired') }))
    } else if (val.length < 2 || val.length > 100) {
      setErrors(prev => ({ ...prev, name: t('views.project.settings.nameLength') }))
    } else {
      setErrors(prev => {
        const next = { ...prev }
        delete next.name
        return next
      })
    }
  }

  const handleDescChange = (val: string) => {
    setDescription(val)
    if (val.length > 500) {
      setErrors(prev => ({ ...prev, description: t('views.project.settings.descTooLong') }))
    } else {
      setErrors(prev => {
        const next = { ...prev }
        delete next.description
        return next
      })
    }
  }

  const validateDates = (start: string, end: string) => {
    if (start && end) {
      if (new Date(start) > new Date(end)) {
        setErrors(prev => ({ ...prev, endDate: t('views.project.settings.endBeforeStart') }))
        return false
      }
    }
    setErrors(prev => {
      const next = { ...prev }
      delete next.endDate
      return next
    })
    return true
  }

  const handleStartDateChange = (val: string) => {
    setStartDate(val)
    validateDates(val, endDate)
  }

  const handleEndDateChange = (val: string) => {
    setEndDate(val)
    validateDates(startDate, val)
  }

  const hasErrors = Object.keys(errors).length > 0 || !name.trim() || name.length < 2 || name.length > 100 || description.length > 500 || (!!startDate && !!endDate && new Date(startDate) > new Date(endDate))
  const isDisabled = !canManage || saving || updateMutation.isPending
  const saveDisabled = isDisabled || hasErrors

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saveDisabled) return

    // Double check date validation
    if (!validateDates(startDate, endDate)) return

    setSaving(true)
    try {
      await updateMutation.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
        type,
        priority,
        color,
        startDate: startDate || undefined,
        endDate: endDate || undefined
      })
      toast.success(t('toast.project.settingsSaved'))
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.project.saveFailedRetry'))
    } finally {
      setSaving(false)
    }
  }

  const handleArchiveRestore = async () => {
    if (!canManage || actionLoading) return
    setActionLoading(true)
    try {
      if (project.status === ProjectStatus.ARCHIVED) {
        await onRestore()
        toast.success(t('toast.project.projectRestored'))
      } else {
        await onArchive()
        toast.success(t('toast.project.projectArchived'))
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.project.operationFailed'))
    } finally {
      setActionLoading(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!canManage || confirmCode !== project.code || deleteLoading) return
    setDeleteLoading(true)
    try {
      await onDelete()
      toast.success(t('toast.project.projectDeleted'))
      setDeleteDialogOpen(false)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.project.deleteProjectFailed'))
    } finally {
      setDeleteLoading(false)
    }
  }

  const formatDateTime = (dateStr: string) => {
    try {
      return format(new Date(dateStr), 'yyyy-MM-dd HH:mm:ss')
    } catch {
      return dateStr
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-in fade-in duration-300">
      {/* Left Column - Form */}
      <div className="lg:col-span-8 bg-zinc-900/30 backdrop-blur-md border border-zinc-800/60 rounded-xl p-6 shadow-xl shadow-black/20">
        <h2 className="text-lg font-semibold text-zinc-100 mb-6">{t('views.project.settings.basicSettings')}</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Project Name */}
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-zinc-300">{t('views.project.settings.projectName')}</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              disabled={isDisabled}
              placeholder={t('views.project.settings.enterName')}
              className="bg-zinc-950/40 border-zinc-800 text-zinc-100 placeholder:text-zinc-400 focus-visible:ring-indigo-500"
              maxLength={100}
              required
            />
            {errors.name && <p className="text-xs text-red-500 font-mono mt-1">{errors.name}</p>}
          </div>

          {/* Project Code */}
          <div className="space-y-1.5">
            <Label htmlFor="code" className="text-zinc-300">{t('views.project.settings.projectCode')}</Label>
            <Input
              id="code"
              value={project.code}
              disabled
              readOnly
              className="bg-zinc-950/20 border-zinc-850 text-zinc-400 font-mono"
            />
            <p className="text-xs text-zinc-400">{t('views.project.settings.codeImmutable')}</p>
          </div>

          {/* Project Description */}
          <div className="space-y-1.5">
            <Label htmlFor="description" className="text-zinc-300">{t('views.project.settings.projectDescription')}</Label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => handleDescChange(e.target.value)}
              disabled={isDisabled}
              placeholder={t('views.project.settings.enterDescription')}
              rows={4}
              maxLength={500}
              className="w-full rounded-md border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder:text-zinc-400 resize-none transition-colors"
            />
            {errors.description && <p className="text-xs text-red-500 font-mono mt-1">{errors.description}</p>}
          </div>

          {/* Project Type & Priority */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="type" className="text-zinc-300">{t('views.project.settings.projectType')}</Label>
              <select
                id="type"
                value={type}
                onChange={(e) => {
                  const val = e.target.value
                  if (val === ProjectType.WEB || val === ProjectType.APP || val === ProjectType.SYSTEM || val === ProjectType.OTHER) {
                    setType(val)
                  }
                }}
                disabled={isDisabled}
                className="w-full rounded-md border border-zinc-850 bg-zinc-950/40 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value={ProjectType.WEB} className="bg-zinc-950 text-zinc-100">{t('views.project.settings.typeWeb')}</option>
                <option value={ProjectType.APP} className="bg-zinc-950 text-zinc-100">{t('views.project.settings.typeApp')}</option>
                <option value={ProjectType.SYSTEM} className="bg-zinc-950 text-zinc-100">{t('views.project.settings.typeSystem')}</option>
                <option value={ProjectType.OTHER} className="bg-zinc-950 text-zinc-100">{t('views.project.settings.typeOther')}</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="priority" className="text-zinc-300">{t('views.project.settings.priority')}</Label>
              <select
                id="priority"
                value={priority}
                onChange={(e) => {
                  const val = e.target.value
                  if (val === ProjectPriority.LOW || val === ProjectPriority.MEDIUM || val === ProjectPriority.HIGH || val === ProjectPriority.URGENT) {
                    setPriority(val)
                  }
                }}
                disabled={isDisabled}
                className="w-full rounded-md border border-zinc-850 bg-zinc-950/40 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value={ProjectPriority.LOW} className="bg-zinc-950 text-zinc-100">{t('views.project.settings.lowPriority')}</option>
                <option value={ProjectPriority.MEDIUM} className="bg-zinc-950 text-zinc-100">{t('views.project.settings.mediumPriority')}</option>
                <option value={ProjectPriority.HIGH} className="bg-zinc-950 text-zinc-100">{t('views.project.settings.highPriority')}</option>
                <option value={ProjectPriority.URGENT} className="bg-zinc-950 text-zinc-100">{t('views.project.settings.urgentPriority')}</option>
              </select>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="startDate" className="text-zinc-300 flex items-center gap-1.5">
                <Calendar size={14} className="text-zinc-400" />
                <span>{t('views.project.settings.startDate')}</span>
              </Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                disabled={isDisabled}
                className="bg-zinc-950/40 border-zinc-800 text-zinc-100 focus-visible:ring-indigo-500 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="endDate" className="text-zinc-300 flex items-center gap-1.5">
                <Calendar size={14} className="text-zinc-400" />
                <span>{t('views.project.settings.endDate')}</span>
              </Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => handleEndDateChange(e.target.value)}
                disabled={isDisabled}
                className="bg-zinc-950/40 border-zinc-800 text-zinc-100 focus-visible:ring-indigo-500 font-mono"
              />
              {errors.endDate && <p className="text-xs text-red-500 font-mono mt-1">{errors.endDate}</p>}
            </div>
          </div>

          {/* Squircle Color Picker */}
          <div className="space-y-2">
            <Label className="text-zinc-300">{t('views.project.settings.themeColor')}</Label>
            <div className="flex flex-wrap gap-3">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => setColor(preset)}
                  className={cn(
                    "w-8 h-8 rounded-[30%] shadow-[inset_0_1.5px_0_0_rgba(255,255,255,0.15)] cursor-pointer transition-transform duration-200 active:scale-90 relative border border-transparent",
                    color.toLowerCase() === preset.toLowerCase()
                      ? "ring-2 ring-offset-2 ring-indigo-500 ring-offset-zinc-900 scale-110"
                      : "hover:scale-110"
                  )}
                  style={{ backgroundColor: preset }}
                  aria-label={`${t('views.project.settings.selectColor')} ${preset}`}
                >
                  {color.toLowerCase() === preset.toLowerCase() && (
                    <span className="absolute inset-0 flex items-center justify-center text-white">
                      <Check className="w-4 h-4" />
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end pt-4 border-t border-zinc-800/60">
            <Button
              type="submit"
              disabled={saveDisabled}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-4 py-2 rounded-lg transition-colors"
            >
              {saving || updateMutation.isPending ? t('views.project.settings.saving') : t('views.project.settings.save')}
            </Button>
          </div>
        </form>
      </div>

      {/* Right Column - Info Card & Danger Zone */}
      <div className="lg:col-span-4 space-y-6">
        {/* Info Card */}
        <div className="bg-zinc-900/30 backdrop-blur-md border border-zinc-800/60 rounded-xl p-6 shadow-xl shadow-black/20 space-y-4">
          <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
            <User size={16} className="text-zinc-400" />
            <span>{t('views.project.settings.ownershipMeta')}</span>
          </h3>
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between py-2 border-b border-zinc-850">
              <span className="text-xs text-zinc-400">{t('views.project.settings.owner')}</span>
              <span className="text-sm font-medium text-zinc-200">{project.ownerName || t('views.project.common.unallocated')}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-zinc-850">
              <span className="text-xs text-zinc-400">{t('views.project.settings.createdAt')}</span>
              <span className="text-sm font-mono text-zinc-300">{formatDateTime(project.createdAt)}</span>
            </div>
          </div>
        </div>

        {/* Danger Zone Panel */}
        {canManage && (
          <div className="bg-pink-950/10 border border-pink-900/20 shadow-lg shadow-pink-950/5 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-pink-500 font-semibold text-sm">
              <ShieldAlert size={16} />
              <span>{t('views.project.settings.dangerZone')}</span>
            </div>
            <p className="text-xs text-zinc-400 leading-normal">
              {t('views.project.settings.dangerZoneDesc')}
            </p>

            <div className="space-y-3 pt-2">
              {/* Archive/Restore Action */}
              <Button
                type="button"
                variant="outline"
                onClick={handleArchiveRestore}
                disabled={actionLoading}
                className="w-full border-zinc-800 hover:bg-zinc-800/50 text-zinc-300 flex items-center justify-center gap-2"
              >
                <Archive size={16} />
                {actionLoading
                  ? t('views.project.settings.processing')
                  : project.status === ProjectStatus.ARCHIVED
                  ? t('views.project.settings.restore')
                  : t('views.project.settings.archive')}
              </Button>

              {/* Delete Action */}
              <Button
                type="button"
                variant="destructive"
                onClick={() => setDeleteDialogOpen(true)}
                className="w-full bg-red-950/40 hover:bg-red-900/40 text-red-400 border border-red-900/30 flex items-center justify-center gap-2"
              >
                <Trash2 size={16} />
                {t('views.project.settings.deleteProject')}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={(open) => {
        setDeleteDialogOpen(open)
        if (!open) setConfirmCode('')
      }}>
        <DialogContent className="max-w-md bg-zinc-950 border border-zinc-800 text-zinc-100">
          <DialogHeader>
            <DialogTitle className="text-zinc-100 flex items-center gap-2">
              <ShieldAlert className="text-red-500" size={20} />
              <span>{t('views.project.settings.deleteTitle')}</span>
            </DialogTitle>
            <DialogDescription className="text-zinc-400 mt-2">
              {t('views.project.settings.deleteDescPrefix')}<span className="font-semibold text-zinc-200">{project.name}</span>{t('views.project.settings.deleteDescSuffix')}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <p className="text-xs text-zinc-400">
                {t('views.project.settings.enterCodeConfirmPrefix')}<span className="font-mono font-bold text-red-400 bg-red-500/10 px-1 py-0.5 rounded">{project.code}</span>{t('views.project.settings.enterCodeConfirmSuffix')}
              </p>
              <Input
                value={confirmCode}
                onChange={(e) => setConfirmCode(e.target.value)}
                placeholder={t('views.project.settings.enterCodePlaceholder')}
                className="bg-zinc-900 border-zinc-800 text-zinc-100 focus-visible:ring-red-500 font-mono"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              type="button"
              onClick={() => {
                setDeleteDialogOpen(false)
                setConfirmCode('')
              }}
              className="border-zinc-800 hover:bg-zinc-900 text-zinc-300"
            >
              {t('views.project.settings.cancel')}
            </Button>
            <Button
              variant="destructive"
              type="button"
              disabled={confirmCode !== project.code || deleteLoading}
              onClick={handleDeleteConfirm}
              className="bg-red-600 hover:bg-red-500 text-white"
            >
              {deleteLoading ? t('views.project.settings.deleting') : t('views.project.settings.confirmDelete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
