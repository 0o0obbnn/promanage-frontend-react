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
import { useProjects } from '@/hooks/useProject'
import { useCreateChange } from '@/hooks/useChange'
import type { ChangeType, ChangePriority } from '@/types/change'

interface ChangeFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId?: number
  onSuccess?: () => void
}

export const ChangeFormModal: React.FC<ChangeFormModalProps> = ({
  open,
  onOpenChange,
  projectId,
  onSuccess
}) => {
  const { t } = useTranslation()
  const { data: projectsData } = useProjects()
  const projects = React.useMemo(() => projectsData?.list || [], [projectsData])
  const createMutation = useCreateChange()

  // Form states
  const [selectedProjectId, setSelectedProjectId] = useState<number>(0)
  const [title, setTitle] = useState('')
  const [type, setType] = useState<ChangeType>('FEATURE')
  const [priority, setPriority] = useState<ChangePriority>('MEDIUM')
  const [description, setDescription] = useState('')
  const [reason, setReason] = useState('')
  const [impactAnalysis, setImpactAnalysis] = useState('')
  const [rollbackPlan, setRollbackPlan] = useState('')
  const [testStrategy, setTestStrategy] = useState('')

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Populate selected project id
  useEffect(() => {
    if (projectId) {
      setSelectedProjectId(projectId)
    } else if (projects.length > 0) {
      setSelectedProjectId(projects[0].id)
    } else {
      setSelectedProjectId(0)
    }
  }, [projectId, projects, open])

  // Reset form when modal opens/closes
  useEffect(() => {
    if (open) {
      setTitle('')
      setType('FEATURE')
      setPriority('MEDIUM')
      setDescription('')
      setReason('')
      setImpactAnalysis('')
      setRollbackPlan('')
      setTestStrategy('')
      setErrors({})
    }
  }, [open])

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!selectedProjectId) {
      newErrors.projectId = t('views.change.errSelectProject')
    }
    if (!title.trim()) {
      newErrors.title = t('views.change.errTitleRequired')
    } else if (title.length < 2 || title.length > 100) {
      newErrors.title = t('views.change.errTitleLength')
    }
    if (!description.trim()) {
      newErrors.description = t('views.change.errDescRequired')
    }
    if (!impactAnalysis.trim()) {
      newErrors.impactAnalysis = t('views.change.errImpactRequired')
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    try {
      await createMutation.mutateAsync({
        title: title.trim(),
        description: description.trim(),
        type,
        priority,
        projectId: selectedProjectId,
        reason: reason.trim() || undefined,
        impactAnalysis: impactAnalysis.trim(),
        rollbackPlan: rollbackPlan.trim() || undefined,
        testStrategy: testStrategy.trim() || undefined,
      })
      
      if (onSuccess) {
        onSuccess()
      }
      onOpenChange(false)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('views.change.createFailed'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-zinc-950 border border-zinc-800 text-zinc-100 max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-zinc-100">{t('views.change.applyChange')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Project Selection */}
          <div className="space-y-1.5">
            <Label htmlFor="change-project-id" className="text-zinc-300">{t('views.change.relatedProject')}</Label>
            <select
              id="change-project-id"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(Number(e.target.value))}
              disabled={!!projectId}
              className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              <option value={0} disabled>{t('views.change.selectProject')}</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            {errors.projectId && <p className="text-xs text-pink-500 font-mono">{errors.projectId}</p>}
          </div>

          {/* Change Title */}
          <div className="space-y-1.5">
            <Label htmlFor="change-title" className="text-zinc-300">{t('views.change.changeTitle')}</Label>
            <Input
              id="change-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('views.change.titlePlaceholder')}
              className="bg-zinc-900 border-zinc-850 focus-visible:ring-indigo-500"
              maxLength={100}
            />
            {errors.title && <p className="text-xs text-pink-500 font-mono">{errors.title}</p>}
          </div>

          {/* Type & Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="change-type" className="text-zinc-300">{t('views.change.changeType')}</Label>
              <select
                id="change-type"
                value={type}
                onChange={(e) => {
                  const val = e.target.value
                  if (val === 'FEATURE' || val === 'BUGFIX' || val === 'OPTIMIZATION' || val === 'REFACTOR' || val === 'CONFIG' || val === 'OTHER') {
                    setType(val)
                  }
                }}
                className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="FEATURE">{t('views.change.typeFeature')}</option>
                <option value="BUGFIX">{t('views.change.typeBugfix')}</option>
                <option value="OPTIMIZATION">{t('views.change.typeOptimization')}</option>
                <option value="REFACTOR">{t('views.change.typeRefactor')}</option>
                <option value="CONFIG">{t('views.change.typeConfig')}</option>
                <option value="OTHER">{t('views.change.typeOther')}</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="change-priority" className="text-zinc-300">{t('views.change.priorityLabel')}</Label>
              <select
                id="change-priority"
                value={priority}
                onChange={(e) => {
                  const val = e.target.value
                  if (val === 'LOW' || val === 'MEDIUM' || val === 'HIGH' || val === 'CRITICAL') {
                    setPriority(val)
                  }
                }}
                className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="LOW">{t('views.change.priorityShortLow')}</option>
                <option value="MEDIUM">{t('views.change.priorityShortMedium')}</option>
                <option value="HIGH">{t('views.change.priorityShortHigh')}</option>
                <option value="CRITICAL">{t('views.change.priorityShortCritical')}</option>
              </select>
            </div>
          </div>

          {/* Change Reason */}
          <div className="space-y-1.5">
            <Label htmlFor="change-reason" className="text-zinc-300">{t('views.change.changeReason')}</Label>
            <Input
              id="change-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('views.change.reasonPlaceholder')}
              className="bg-zinc-900 border-zinc-850 focus-visible:ring-indigo-500"
            />
          </div>

          {/* Change Description */}
          <div className="space-y-1.5">
            <Label htmlFor="change-desc" className="text-zinc-300">{t('views.change.changeDescription')}</Label>
            <textarea
              id="change-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('views.change.descPlaceholder')}
              rows={3}
              className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none font-sans"
            />
            {errors.description && <p className="text-xs text-pink-500 font-mono">{errors.description}</p>}
          </div>

          {/* Impact Analysis */}
          <div className="space-y-1.5">
            <Label htmlFor="change-impact-analysis" className="text-zinc-300">{t('views.change.impactAnalysis')}</Label>
            <textarea
              id="change-impact-analysis"
              value={impactAnalysis}
              onChange={(e) => setImpactAnalysis(e.target.value)}
              placeholder={t('views.change.impactPlaceholder')}
              rows={3}
              className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none font-sans"
            />
            {errors.impactAnalysis && <p className="text-xs text-pink-500 font-mono">{errors.impactAnalysis}</p>}
          </div>

          {/* Rollback Plan */}
          <div className="space-y-1.5">
            <Label htmlFor="change-rollback-plan" className="text-zinc-300">{t('views.change.rollbackPlanOptional')}</Label>
            <textarea
              id="change-rollback-plan"
              value={rollbackPlan}
              onChange={(e) => setRollbackPlan(e.target.value)}
              placeholder={t('views.change.rollbackPlaceholder')}
              rows={2}
              className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none font-sans"
            />
          </div>

          {/* Test Strategy */}
          <div className="space-y-1.5">
            <Label htmlFor="change-test-strategy" className="text-zinc-300">{t('views.change.testStrategyOptional')}</Label>
            <textarea
              id="change-test-strategy"
              value={testStrategy}
              onChange={(e) => setTestStrategy(e.target.value)}
              placeholder={t('views.change.testStrategyPlaceholder')}
              rows={2}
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
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="bg-indigo-650 hover:bg-indigo-700 text-white transition-colors"
            >
              {createMutation.isPending ? t('views.change.submittingForm') : t('views.change.submitApply')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
