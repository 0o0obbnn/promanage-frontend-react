import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  TestCase,
  TestCasePriority,
  TestCaseType,
  TestCaseFormData,
  TestStep
} from '@/types/test'
import { useCreateTestCase, useUpdateTestCase } from '@/hooks/useTest'
import { useProjectMembers } from '@/hooks/useProject'
import { Plus, Trash, ArrowUp, ArrowDown, X, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

interface TestCaseFormModalProps {
  open: boolean
  onClose: () => void
  projectId: number
  testCase?: TestCase // If provided, we are in edit mode
}

const TYPE_MAP: Record<string, TestCaseType> = {
  [TestCaseType.FUNCTIONAL]: TestCaseType.FUNCTIONAL,
  [TestCaseType.UI]: TestCaseType.UI,
  [TestCaseType.PERFORMANCE]: TestCaseType.PERFORMANCE,
  [TestCaseType.SECURITY]: TestCaseType.SECURITY,
  [TestCaseType.INTEGRATION]: TestCaseType.INTEGRATION,
  [TestCaseType.REGRESSION]: TestCaseType.REGRESSION,
  [TestCaseType.ACCEPTANCE]: TestCaseType.ACCEPTANCE,
  [TestCaseType.UNIT]: TestCaseType.UNIT,
}

const PRIORITY_MAP: Record<string, TestCasePriority> = {
  [TestCasePriority.LOW]: TestCasePriority.LOW,
  [TestCasePriority.MEDIUM]: TestCasePriority.MEDIUM,
  [TestCasePriority.HIGH]: TestCasePriority.HIGH,
  [TestCasePriority.URGENT]: TestCasePriority.URGENT,
}

export function TestCaseFormModal({ open, onClose, projectId, testCase }: TestCaseFormModalProps) {
  const { t } = useTranslation()
  const isEdit = !!testCase

  // Form states
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [preconditions, setPreconditions] = useState('')
  const [type, setType] = useState<TestCaseType>(TestCaseType.FUNCTIONAL)
  const [priority, setPriority] = useState<TestCasePriority>(TestCasePriority.MEDIUM)
  const [assigneeId, setAssigneeId] = useState<number | undefined>(undefined)
  const [testData, setTestData] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [steps, setSteps] = useState<Omit<TestStep, 'id'>[]>([
    { stepNumber: 1, description: '', expectedResult: '' }
  ])

  // Queries & Mutations
  const { data: membersPage } = useProjectMembers(projectId)
  const members = membersPage?.list ?? []

  const createTestCaseMutation = useCreateTestCase()
  const updateTestCaseMutation = useUpdateTestCase(testCase?.id ?? 0, projectId)

  // Initialize form on edit mode
  useEffect(() => {
    if (open) {
      if (testCase) {
        setTitle(testCase.title)
        setDescription(testCase.description)
        setPreconditions(testCase.preconditions ?? '')
        setType(testCase.type)
        setPriority(testCase.priority)
        setAssigneeId(testCase.assignee?.id)
        setTestData(testCase.testData ?? '')
        setTags(testCase.tags ?? [])
        setTagInput('')
        if (testCase.steps && testCase.steps.length > 0) {
          setSteps(testCase.steps.map(s => ({
            stepNumber: s.stepNumber,
            description: s.description,
            expectedResult: s.expectedResult
          })))
        } else {
          setSteps([{ stepNumber: 1, description: '', expectedResult: '' }])
        }
      } else {
        // Reset form for create mode
        setTitle('')
        setDescription('')
        setPreconditions('')
        setType(TestCaseType.FUNCTIONAL)
        setPriority(TestCasePriority.MEDIUM)
        setAssigneeId(undefined)
        setTestData('')
        setTags([])
        setTagInput('')
        setSteps([{ stepNumber: 1, description: '', expectedResult: '' }])
      }
    }
  }, [open, testCase])

  // Step operations
  const addStep = () => {
    setSteps(prev => [
      ...prev,
      { stepNumber: prev.length + 1, description: '', expectedResult: '' }
    ])
  }

  const updateStep = (index: number, field: 'description' | 'expectedResult', value: string) => {
    setSteps(prev => {
      const next = [...prev]
      const current = next[index]
      if (!current) return prev
      next[index] = {
        ...current,
        [field]: value
      }
      return next
    })
  }

  const deleteStep = (index: number) => {
    if (steps.length <= 1) return
    setSteps(prev => {
      const filtered = prev.filter((_, idx) => idx !== index)
      return filtered.map((step, idx) => ({
        ...step,
        stepNumber: idx + 1
      }))
    })
  }

  const moveStep = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return
    if (direction === 'down' && index === steps.length - 1) return

    const targetIndex = direction === 'up' ? index - 1 : index + 1
    setSteps(prev => {
      const next = [...prev]
      const temp = next[index]
      const target = next[targetIndex]
      if (!temp || !target) return prev
      next[index] = target
      next[targetIndex] = temp

      // Re-assign step numbers
      return next.map((step, idx) => ({
        ...step,
        stepNumber: idx + 1
      }))
    })
  }

  // Tags operations
  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault()
      if (!tags.includes(tagInput.trim())) {
        setTags(prev => [...prev, tagInput.trim()])
      }
      setTagInput('')
    }
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(prev => prev.filter(t => t !== tagToRemove))
  }

  // Form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    // Simple validation for steps
    const validSteps = steps.filter(s => s.description.trim())
    if (validSteps.length === 0) {
      toast.error(t('toast.test.fillValidStep'))
      return
    }

    const formData: TestCaseFormData = {
      title: title.trim(),
      description: description.trim(),
      priority,
      type,
      projectId,
      preconditions: preconditions.trim() || undefined,
      steps: validSteps,
      testData: testData.trim() || undefined,
      assigneeId,
      tags
    }

    try {
      if (isEdit) {
        await updateTestCaseMutation.mutateAsync(formData)
      } else {
        await createTestCaseMutation.mutateAsync(formData)
      }
      onClose()
    } catch {
      // Handled by mutation hook
    }
  }

  const isSaving = createTestCaseMutation.isPending || updateTestCaseMutation.isPending

  return (
    <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="max-w-4xl bg-zinc-950 border border-zinc-800 text-zinc-100 max-h-[90vh] overflow-y-auto shadow-2xl p-6 rounded-xl">
        <DialogHeader className="border-b border-zinc-800/60 pb-4 mb-6">
          <DialogTitle className="text-xl font-bold flex items-center gap-2 text-indigo-400">
            <Sparkles className="w-5 h-5" />
            {isEdit ? t('views.test.testCases.titleEdit') : t('views.test.testCases.titleCreate')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="title" className="text-sm font-semibold text-zinc-300">{t('views.test.testCases.caseTitle')} <span className="text-red-500">*</span></Label>
                <Input
                  id="title"
                  placeholder={t('views.test.testCases.caseTitlePlaceholder')}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 w-full bg-zinc-900/40 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm h-10"
                  required
                />
              </div>

              <div>
                <Label htmlFor="description" className="text-sm font-semibold text-zinc-300">{t('views.test.testCases.description')}</Label>
                <textarea
                  id="description"
                  placeholder={t('views.test.testCases.descriptionPlaceholder')}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1.5 w-full h-24 bg-zinc-900/40 border border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm p-3 resize-none focus:outline-none"
                />
              </div>

              <div>
                <Label htmlFor="preconditions" className="text-sm font-semibold text-zinc-300">{t('views.test.testCases.preconditions')}</Label>
                <textarea
                  id="preconditions"
                  placeholder={t('views.test.testCases.preconditionsPlaceholder')}
                  value={preconditions}
                  onChange={(e) => setPreconditions(e.target.value)}
                  className="mt-1.5 w-full h-20 bg-zinc-900/40 border border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm p-3 resize-none focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="type" className="text-sm font-semibold text-zinc-300">{t('views.test.testCases.type')}</Label>
                  <select
                    id="type"
                    value={type}
                    onChange={(e) => {
                      const val = TYPE_MAP[e.target.value]
                      if (val) setType(val)
                    }}
                    className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 text-sm text-zinc-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none h-10"
                  >
                    <option value={TestCaseType.FUNCTIONAL}>{t('views.test.testCases.typeFunctional')}</option>
                    <option value={TestCaseType.UI}>{t('views.test.testCases.typeUi')}</option>
                    <option value={TestCaseType.PERFORMANCE}>{t('views.test.testCases.typePerformance')}</option>
                    <option value={TestCaseType.SECURITY}>{t('views.test.testCases.typeSecurity')}</option>
                    <option value={TestCaseType.INTEGRATION}>{t('views.test.testCases.typeIntegration')}</option>
                    <option value={TestCaseType.REGRESSION}>{t('views.test.testCases.typeRegression')}</option>
                    <option value={TestCaseType.ACCEPTANCE}>{t('views.test.testCases.typeAcceptance')}</option>
                    <option value={TestCaseType.UNIT}>{t('views.test.testCases.typeUnit')}</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="priority" className="text-sm font-semibold text-zinc-300">{t('views.test.testCases.priority')}</Label>
                  <select
                    id="priority"
                    value={priority}
                    onChange={(e) => {
                      const val = PRIORITY_MAP[e.target.value]
                      if (val) setPriority(val)
                    }}
                    className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 text-sm text-zinc-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none h-10"
                  >
                    <option value={TestCasePriority.LOW}>{t('views.test.testCases.priorityLow')}</option>
                    <option value={TestCasePriority.MEDIUM}>{t('views.test.testCases.priorityMedium')}</option>
                    <option value={TestCasePriority.HIGH}>{t('views.test.testCases.priorityHigh')}</option>
                    <option value={TestCasePriority.URGENT}>{t('views.test.testCases.priorityUrgent')}</option>
                  </select>
                </div>
              </div>

              <div>
                <Label htmlFor="assignee" className="text-sm font-semibold text-zinc-300">{t('views.test.testCases.assignee')}</Label>
                <select
                  id="assignee"
                  value={assigneeId || ''}
                  onChange={(e) => setAssigneeId(e.target.value ? Number(e.target.value) : undefined)}
                  className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 text-sm text-zinc-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none h-10"
                >
                  <option value="">{t('views.test.testCases.unassigned')}</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.realName || member.username}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="testData" className="text-sm font-semibold text-zinc-300">{t('views.test.testCases.testData')}</Label>
                <textarea
                  id="testData"
                  placeholder={t('views.test.testCases.testDataPlaceholder')}
                  value={testData}
                  onChange={(e) => setTestData(e.target.value)}
                  className="mt-1.5 w-full h-20 bg-zinc-900/40 border border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm p-3 resize-none focus:outline-none"
                />
              </div>

              <div>
                <Label htmlFor="tags" className="text-sm font-semibold text-zinc-300">{t('views.test.testCases.tags')}</Label>
                <div className="mt-1.5 flex flex-wrap gap-2 p-2 border border-zinc-800 bg-zinc-900/40 rounded-lg focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 transition-all duration-200">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 bg-indigo-950/40 border border-indigo-900/60 text-indigo-300 text-xs px-2 py-0.5 rounded"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="text-indigo-400 hover:text-indigo-200 focus:outline-none"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    placeholder={t('views.test.testCases.tagsPlaceholder')}
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleAddTag}
                    className="flex-1 min-w-[120px] bg-transparent text-sm text-zinc-100 border-none outline-none focus:ring-0 p-0"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Step Editor */}
          <div className="border-t border-zinc-800/60 pt-6">
            <div className="flex items-center justify-between mb-4">
              <Label className="text-base font-bold text-zinc-200">{t('views.test.testCases.stepsTitle')}</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addStep}
                className="bg-indigo-950/40 hover:bg-indigo-900/60 border-indigo-900/50 hover:border-indigo-800/80 text-indigo-300 text-xs flex items-center gap-1 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('views.test.testCases.addStep')}
              </Button>
            </div>

            <div className="space-y-4">
              {steps.map((step, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-4 p-4 bg-zinc-900/20 border border-zinc-800/55 rounded-xl transition-all duration-300 hover:border-zinc-800"
                >
                  <div className="flex flex-col items-center justify-center pt-2">
                    <span className="w-6 h-6 rounded-full bg-zinc-800 text-zinc-300 text-xs font-bold flex items-center justify-center shadow-md">
                      {step.stepNumber}
                    </span>
                    <div className="flex flex-col gap-1 mt-2.5">
                      <button
                        type="button"
                        onClick={() => moveStep(idx, 'up')}
                        disabled={idx === 0}
                        className="text-zinc-400 hover:text-zinc-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveStep(idx, 'down')}
                        disabled={idx === steps.length - 1}
                        className="text-zinc-400 hover:text-zinc-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs font-semibold text-zinc-400">{t('views.test.testCases.stepAction')} <span className="text-red-500">*</span></Label>
                      <textarea
                        placeholder={t('views.test.testCases.stepActionPlaceholder', { num: step.stepNumber })}
                        value={step.description}
                        onChange={(e) => updateStep(idx, 'description', e.target.value)}
                        className="mt-1 w-full h-16 bg-zinc-950/40 border border-zinc-850 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-xs p-2 resize-none focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-semibold text-zinc-400">{t('views.test.testCases.stepExpected')} <span className="text-red-500">*</span></Label>
                      <textarea
                        placeholder={t('views.test.testCases.stepExpectedPlaceholder', { num: step.stepNumber })}
                        value={step.expectedResult}
                        onChange={(e) => updateStep(idx, 'expectedResult', e.target.value)}
                        className="mt-1 w-full h-16 bg-zinc-950/40 border border-zinc-850 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-xs p-2 resize-none focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div className="pt-5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteStep(idx)}
                      disabled={steps.length <= 1}
                      className="text-zinc-400 hover:text-red-400 disabled:opacity-35 transition-colors"
                    >
                      <Trash className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="border-t border-zinc-800/60 pt-4 mt-6 flex justify-end gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className="text-zinc-400 hover:text-zinc-200 border border-transparent hover:bg-zinc-900 rounded-lg"
            >
              {t('views.test.testCases.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 px-6 rounded-lg transition-all active:scale-95 duration-150"
            >
              {isSaving ? t('views.test.testCases.saving') : t('views.test.testCases.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
