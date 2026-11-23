import React, { useState, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Search,
  Plus,
  Filter,
  User,
  Sparkles,
  Trash2,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react'
import { AuthImage } from '@/components/common/AuthImage'
import { useProjects } from '@/hooks/useProject'
import { useBugs, useCreateBug, useUpdateBugStatus } from '@/hooks/useTest'
import { useProjectMembers } from '@/hooks/useProject'
import { useAuthStore } from '@/stores/useAuthStore'
import { can } from '@/lib/permissions'
import { Bug, BugSeverity, BugStatus, TestCasePriority, BugFormData } from '@/types/test'
import { uploadDocument } from '@/api/modules/document'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
const FILTER_SEVERITY_MAP: Record<string, BugSeverity | 'ALL'> = {
  'ALL': 'ALL',
  [BugSeverity.BLOCKER]: BugSeverity.BLOCKER,
  [BugSeverity.CRITICAL]: BugSeverity.CRITICAL,
  [BugSeverity.MAJOR]: BugSeverity.MAJOR,
  [BugSeverity.MINOR]: BugSeverity.MINOR,
  [BugSeverity.TRIVIAL]: BugSeverity.TRIVIAL,
}

const FILTER_PRIORITY_MAP: Record<string, TestCasePriority | 'ALL'> = {
  'ALL': 'ALL',
  [TestCasePriority.LOW]: TestCasePriority.LOW,
  [TestCasePriority.MEDIUM]: TestCasePriority.MEDIUM,
  [TestCasePriority.HIGH]: TestCasePriority.HIGH,
  [TestCasePriority.URGENT]: TestCasePriority.URGENT,
}

const SEVERITY_MAP: Record<string, BugSeverity> = {
  [BugSeverity.BLOCKER]: BugSeverity.BLOCKER,
  [BugSeverity.CRITICAL]: BugSeverity.CRITICAL,
  [BugSeverity.MAJOR]: BugSeverity.MAJOR,
  [BugSeverity.MINOR]: BugSeverity.MINOR,
  [BugSeverity.TRIVIAL]: BugSeverity.TRIVIAL,
}

const PRIORITY_MAP: Record<string, TestCasePriority> = {
  [TestCasePriority.LOW]: TestCasePriority.LOW,
  [TestCasePriority.MEDIUM]: TestCasePriority.MEDIUM,
  [TestCasePriority.HIGH]: TestCasePriority.HIGH,
  [TestCasePriority.URGENT]: TestCasePriority.URGENT,
}

interface BugListProps {
  projectId?: number
  showHeader?: boolean
}

export function BugList({ projectId: propProjectId, showHeader = true }: BugListProps = {}) {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const view = searchParams.get('view') || 'kanban'

  const handleViewChange = (newView: 'kanban' | 'list') => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev)
      next.set('view', newView)
      return next
    })
  }

  // Active Project Selector
  const { data: projectsData } = useProjects()
  const projects = useMemo(() => projectsData?.list || [], [projectsData])
  const [selectedProjectId, setSelectedProjectId] = useState<number | ''>('')

  const activeProjectId = useMemo(() => {
    if (propProjectId) return propProjectId
    if (selectedProjectId) return selectedProjectId
    if (projects.length > 0) return projects[0]?.id ?? ''
    return ''
  }, [propProjectId, selectedProjectId, projects])

  React.useEffect(() => {
    const first = projects[0]
    if (first && !selectedProjectId) {
      setSelectedProjectId(first.id)
    }
  }, [projects, selectedProjectId])

  // Filtering states
  const [searchKeyword, setSearchKeyword] = useState('')
  const [filterSeverity, setFilterSeverity] = useState<BugSeverity | 'ALL'>('ALL')
  const [filterPriority, setFilterPriority] = useState<TestCasePriority | 'ALL'>('ALL')
  const [showFilters, setShowFilters] = useState(false)

  // Creation Modal States
  const [createOpen, setCreateOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [severity, setSeverity] = useState<BugSeverity>(BugSeverity.MAJOR)
  const [priority, setPriority] = useState<TestCasePriority>(TestCasePriority.MEDIUM)
  const [assigneeId, setAssigneeId] = useState<number | undefined>(undefined)
  const [environment, setEnvironment] = useState('')
  const [expectedBehavior, setExpectedBehavior] = useState('')
  const [actualBehavior, setActualBehavior] = useState('')
  const [stepsInput, setStepsInput] = useState<string[]>([''])
  const [tags] = useState<string[]>([])

  const [descriptionScreenshots, setDescriptionScreenshots] = useState<string[]>([])
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  // Keydown ESC to close Lightbox
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        setPreviewUrl(null)
      }
    }
    if (previewUrl) {
      window.addEventListener('keydown', handleKeyDown, true)
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [previewUrl])

  const [, setIsUploading] = useState(false)

  const handleUploadFile = async (file: File): Promise<string> => {
    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('projectId', String(activeProjectId))
      formData.append('title', file.name || 'bug-screenshot.png')
      formData.append('description', t('views.test.bugs.bugScreenshot'))
      
      const res = await uploadDocument(formData)
      return res.url
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : t('toast.project.unknownError')
      toast.error(t('toast.project.fileUploadFailed', { error: errMsg }))
      throw err
    } finally {
      setIsUploading(false)
    }
  }

  const handlePasteDescription = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items
    if (!items) return
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      if (!item) continue
      if (item.type.indexOf('image') !== -1) {
        const file = item.getAsFile()
        if (file) {
          e.preventDefault()
          const toastId = toast.loading(t('toast.project.uploadingScreenshot'))
          try {
            const url = await handleUploadFile(file)
            setDescriptionScreenshots(prev => [...prev, url])
            toast.success(t('toast.project.screenshotPasted'), { id: toastId })
          } catch {
            toast.error(t('toast.project.screenshotUploadFailed'), { id: toastId })
          }
        }
      }
    }
  }

  // API Queries & Mutations
  const { data: bugsPage, isLoading: isBugsLoading } = useBugs({
    projectId: activeProjectId ? Number(activeProjectId) : undefined,
    keyword: searchKeyword.trim() || undefined,
    severity: filterSeverity === 'ALL' ? undefined : filterSeverity,
    priority: filterPriority === 'ALL' ? undefined : filterPriority,
    page: 1,
    pageSize: 100
  })
  const bugs = useMemo(() => bugsPage?.list ?? [], [bugsPage?.list])

  const { data: membersPage } = useProjectMembers(Number(activeProjectId))
  const members = membersPage?.list ?? []

  const createBugMutation = useCreateBug(Number(activeProjectId))
  const updateBugStatusMutation = useUpdateBugStatus(0, Number(activeProjectId))

  // Permission: 拖拽改状态为写操作,无 testcase:update 时禁用拖拽(对齐 TaskKanbanView)
  const permissions = useAuthStore((s) => s.permissions)
  const userInfo = useAuthStore((s) => s.userInfo)
  const roleCodes = (userInfo?.roles ?? []).map((r) => r.roleCode)
  const canUpdateBug = can(permissions, ['testcase:update'], true, roleCodes)

  // Drag and drop state
  const [draggedBugId, setDraggedBugId] = useState<number | null>(null)
  const [dragOverCol, setDragOverCol] = useState<string | null>(null)

  // Kanban Columns configuration
  const kanbanColumns = [
    { id: 'OPEN', label: t('views.test.bugs.kanbanColOpen'), bg: 'bg-zinc-900/40 border-zinc-800/80', text: 'text-zinc-400' },
    { id: 'IN_PROGRESS', label: t('views.test.bugs.kanbanColInProgress'), bg: 'bg-indigo-950/10 border-indigo-900/20', text: 'text-indigo-400' },
    { id: 'RESOLVED', label: t('views.test.bugs.kanbanColResolved'), bg: 'bg-emerald-950/10 border-emerald-900/20', text: 'text-emerald-400' },
    { id: 'CLOSED', label: t('views.test.bugs.kanbanColClosed'), bg: 'bg-zinc-950/40 border-zinc-900/40', text: 'text-zinc-400' }
  ]

  // Group bugs by column
  const groupedBugs = useMemo(() => {
    const groups: Record<string, Bug[]> = {
      OPEN: [],
      IN_PROGRESS: [],
      RESOLVED: [],
      CLOSED: []
    }
    bugs.forEach(bug => {
      // Maps REOPENED back to OPEN column
      const col = bug.status === BugStatus.REOPENED ? 'OPEN' : bug.status
      if (groups[col]) {
        groups[col].push(bug)
      } else {
        groups['OPEN']?.push(bug)
      }
    })
    return groups
  }, [bugs])

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, id: number) => {
    setDraggedBugId(id)
    e.dataTransfer.setData('text/plain', String(id))
  }

  const handleDragOver = (e: React.DragEvent, colId: string) => {
    if (!canUpdateBug) return
    e.preventDefault()
    setDragOverCol(colId)
  }

  const handleDrop = async (e: React.DragEvent, colId: string) => {
    e.preventDefault()
    if (!canUpdateBug) return
    setDragOverCol(null)
    const bugId = Number(e.dataTransfer.getData('text/plain') || draggedBugId)
    if (!bugId) return

    const targetBug = bugs.find(b => b.id === bugId)
    if (!targetBug) return

    const originalCol = targetBug.status === BugStatus.REOPENED ? 'OPEN' : targetBug.status
    if (originalCol === colId) return

    await applyBugStatusChange(bugId, targetBug.status, colId, 'drag')
    setDraggedBugId(null)
  }

  // Shared status-change routine used by both drag-drop and the keyboard move buttons (C4).
  const applyBugStatusChange = async (
    bugId: number,
    fromStatus: string,
    toColId: string,
    source: 'drag' | 'keyboard'
  ) => {
    const targetBug = bugs.find(b => b.id === bugId)
    if (!targetBug) return
    try {
      await updateBugStatusMutation.mutateAsync({
        id: bugId,
        status: toColId,
        comment: t('views.test.bugs.statusChangeComment', {
          source: source === 'drag' ? t('views.test.bugs.statusChangeDrag') : t('views.test.bugs.statusChangeKeyboard'),
          from: fromStatus,
          to: toColId
        })
      }, {
        onSuccess: () => {
          // Temporarily override target mutation ID configuration in onSuccess invalidation
          updateBugStatusMutation.reset()
        }
      })
      toast.success(t('toast.test.bugStatusUpdated', { id: bugId, status: toColId }))
    } catch {
      // Handled by hook
    }
  }

  // C4 (WCAG 2.1.1): keyboard alternative to drag — move bug to the previous/next column.
  const moveBugToAdjacentColumn = async (bug: Bug, direction: -1 | 1) => {
    if (!canUpdateBug) return
    const currentIndex = kanbanColumns.findIndex((c) => c.id === (
      bug.status === BugStatus.REOPENED ? 'OPEN' : bug.status
    ))
    if (currentIndex === -1) return
    const targetIndex = currentIndex + direction
    if (targetIndex < 0 || targetIndex >= kanbanColumns.length) return
    const target = kanbanColumns[targetIndex]
    if (!target) return
    await applyBugStatusChange(bug.id, bug.status, target.id, 'keyboard')
  }

  // Bug step inputs
  const handleStepChange = (index: number, val: string) => {
    setStepsInput(prev => {
      const next = [...prev]
      next[index] = val
      return next
    })
  }

  const addStepInput = () => {
    setStepsInput(prev => [...prev, ''])
  }

  const removeStepInput = (index: number) => {
    if (stepsInput.length <= 1) return
    setStepsInput(prev => prev.filter((_, idx) => idx !== index))
  }

  // Submit new bug
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || (!description.trim() && descriptionScreenshots.length === 0)) return

    const cleanSteps = stepsInput.map(s => s.trim()).filter(Boolean)

    let finalDescription = description.trim()
    if (descriptionScreenshots.length > 0) {
      const screenshotMarkdown = descriptionScreenshots.map(url => `\n![${t('views.test.bugs.screenshotMarkdown')}](${url})`).join('')
      finalDescription = finalDescription ? `${finalDescription}${screenshotMarkdown}` : screenshotMarkdown.trim()
    }

    const formData: BugFormData = {
      title: title.trim(),
      description: finalDescription,
      severity,
      priority,
      projectId: Number(activeProjectId),
      environment: environment.trim() || undefined,
      stepsToReproduce: cleanSteps,
      expectedBehavior: expectedBehavior.trim() || undefined,
      actualBehavior: actualBehavior.trim() || undefined,
      assigneeId,
      tags
    }

    try {
      await createBugMutation.mutateAsync(formData)
      setCreateOpen(false)
      // Reset
      setTitle('')
      setDescription('')
      setSeverity(BugSeverity.MAJOR)
      setPriority(TestCasePriority.MEDIUM)
      setAssigneeId(undefined)
      setEnvironment('')
      setExpectedBehavior('')
      setActualBehavior('')
      setStepsInput([''])
      setDescriptionScreenshots([])
    } catch {
      // Handled
    }
  }

  // Helper styles
  const getSeverityColor = (sev: BugSeverity) => {
    switch (sev) {
      case BugSeverity.BLOCKER:
        return 'text-rose-500 bg-rose-500/10 border-rose-500/35'
      case BugSeverity.CRITICAL:
        return 'text-red-400 bg-red-400/10 border-red-400/35'
      case BugSeverity.MAJOR:
        return 'text-orange-400 bg-orange-400/10 border-orange-400/35'
      case BugSeverity.MINOR:
        return 'text-blue-400 bg-blue-400/10 border-blue-400/35'
      case BugSeverity.TRIVIAL:
        return 'text-zinc-400 bg-zinc-400/10 border-zinc-400/35'
    }
  }

  const getPriorityColor = (p: TestCasePriority) => {
    switch (p) {
      case TestCasePriority.URGENT:
        return 'text-red-400 bg-red-950/20'
      case TestCasePriority.HIGH:
        return 'text-orange-400 bg-orange-950/20'
      case TestCasePriority.MEDIUM:
        return 'text-blue-400 bg-blue-950/20'
      case TestCasePriority.LOW:
        return 'text-zinc-400 bg-zinc-900/40'
    }
  }

  return (
    <div className="space-y-6">
      
      {/* Top Header */}
      {showHeader && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <div>
            <h1 className="text-2xl font-bold text-zinc-100 flex items-center gap-2">
              {t('views.test.bugs.headerTitle')}
              <span className="text-xs font-normal text-rose-400 bg-rose-950/40 border border-rose-900/60 px-2 py-0.5 rounded-full">
                Bug Kanban
              </span>
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              {t('views.test.bugs.headerSubtitle')}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-400 font-semibold whitespace-nowrap">{t('views.test.bugs.currentProject')}</span>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value ? Number(e.target.value) : '')}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 text-sm text-zinc-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            >
              {projects.map((proj) => (
                <option key={proj.id} value={proj.id}>
                  {proj.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Filter & Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 max-w-lg">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
            <Input
              placeholder={t('views.test.bugs.searchPlaceholder')}
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              className="w-full bg-zinc-900/40 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm pl-9"
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setShowFilters(!showFilters)}
            className={`border-zinc-800 text-zinc-400 hover:text-zinc-200 rounded-lg ${
              showFilters ? 'bg-zinc-800' : ''
            }`}
          >
            <Filter className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex items-center gap-3">
          {/* Segmented Control for Dual View */}
          <div className="flex items-center bg-zinc-900 border border-zinc-800 p-0.5 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => handleViewChange('kanban')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-md font-semibold transition-all duration-150 ${
                view === 'kanban'
                  ? 'bg-zinc-800 text-indigo-400 border border-zinc-700/50 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              {t('views.test.bugs.viewKanban')}
            </button>
            <button
              type="button"
              onClick={() => handleViewChange('list')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-md font-semibold transition-all duration-150 ${
                view === 'list'
                  ? 'bg-zinc-800 text-indigo-400 border border-zinc-700/50 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              {t('views.test.bugs.viewList')}
            </button>
          </div>

          <Button
            onClick={() => setCreateOpen(true)}
            className="bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/20 text-sm flex items-center gap-1 rounded-lg"
          >
            <Plus className="w-4 h-4" />
            {t('views.test.bugs.reportBug')}
          </Button>
        </div>
      </div>

      {/* Advanced Filters */}
      {showFilters && (
        <div className="bg-zinc-900/35 border border-zinc-800/80 p-4 rounded-xl grid grid-cols-1 md:grid-cols-2 gap-4 animate-in slide-in-from-top-2 duration-200">
          <div>
            <Label className="text-xs text-zinc-400">{t('views.test.bugs.filterSeverity')}</Label>
            <select
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(FILTER_SEVERITY_MAP[e.target.value] ?? 'ALL')}
              className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 outline-none"
            >
              <option value="ALL">{t('views.test.bugs.filterAllSeverity')}</option>
              <option value={BugSeverity.BLOCKER}>{t('views.test.bugs.filterSeverityBlocker')}</option>
              <option value={BugSeverity.CRITICAL}>{t('views.test.bugs.filterSeverityCritical')}</option>
              <option value={BugSeverity.MAJOR}>{t('views.test.bugs.filterSeverityMajor')}</option>
              <option value={BugSeverity.MINOR}>{t('views.test.bugs.filterSeverityMinor')}</option>
              <option value={BugSeverity.TRIVIAL}>{t('views.test.bugs.filterSeverityTrivial')}</option>
            </select>
          </div>

          <div>
            <Label className="text-xs text-zinc-400">{t('views.test.bugs.filterPriority')}</Label>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(FILTER_PRIORITY_MAP[e.target.value] ?? 'ALL')}
              className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 outline-none"
            >
              <option value="ALL">{t('views.test.bugs.filterAllPriority')}</option>
              <option value={TestCasePriority.LOW}>{t('views.test.index.priorityLow')}</option>
              <option value={TestCasePriority.MEDIUM}>{t('views.test.index.priorityMedium')}</option>
              <option value={TestCasePriority.HIGH}>{t('views.test.index.priorityHigh')}</option>
              <option value={TestCasePriority.URGENT}>{t('views.test.index.priorityUrgent')}</option>
            </select>
          </div>
        </div>
      )}

      {/* View switching logic */}
      {view === 'list' ? (
        <div className="bg-zinc-900/20 border border-zinc-850 rounded-xl overflow-hidden shadow-xl animate-in fade-in duration-200">
          {isBugsLoading ? (
            <p className="text-center text-zinc-400 text-sm py-12">{t('views.test.bugs.loadingBugs')}</p>
          ) : bugs.length === 0 ? (
            <div className="text-center py-16 text-zinc-400">
              <Sparkles className="w-10 h-10 mx-auto mb-3 text-zinc-700" />
              <p className="text-sm">{t('views.test.bugs.emptyBugs')}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-850 bg-zinc-900/40 text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                    <th className="py-4 px-4 w-24">ID</th>
                    <th className="py-4 px-3">{t('views.test.bugs.colBugTitle')}</th>
                    <th className="py-4 px-3 w-32">{t('views.test.bugs.colSeverity')}</th>
                    <th className="py-4 px-3 w-32">{t('views.test.bugs.colPriority')}</th>
                    <th className="py-4 px-3 w-36">{t('views.test.bugs.colStatus')}</th>
                    <th className="py-4 px-3 w-40">{t('views.test.bugs.colAssignee')}</th>
                    <th className="py-4 px-4 w-44">{t('views.test.bugs.colCreatedAt')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850 text-sm text-zinc-300">
                  {bugs.map((bug) => (
                    <tr
                      key={bug.id}
                      onClick={() => navigate(`/test/bugs/${bug.id}`)}
                      className="hover:bg-zinc-900/30 cursor-pointer transition-colors duration-150"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs text-zinc-400">
                        #BUG-{bug.id}
                      </td>
                      <td className="py-3.5 px-3 font-bold text-zinc-200">
                        {bug.title}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] border font-semibold ${getSeverityColor(bug.severity)}`}>
                          {bug.severity}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold ${getPriorityColor(bug.priority)}`}>
                          {bug.priority}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                          bug.status === BugStatus.RESOLVED ? 'text-emerald-400 bg-emerald-950/30' :
                          bug.status === BugStatus.IN_PROGRESS ? 'text-indigo-400 bg-indigo-950/30' :
                          bug.status === BugStatus.CLOSED ? 'text-zinc-400 bg-zinc-900' :
                          'text-rose-400 bg-rose-950/30'
                        }`}>
                          {bug.status === BugStatus.REOPENED ? 'REOPENED' : bug.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-zinc-400">
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-zinc-400" />
                          {bug.assignee?.name ?? t('views.test.bugs.unassigned')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-zinc-400 font-mono">
                        {bug.createdAt ? new Date(bug.createdAt).toLocaleString() : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* Kanban Board Container */
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start h-[calc(100vh-280px)] min-h-[450px]">
          {kanbanColumns.map((col, colIndex) => {
            const columnBugs = groupedBugs[col.id] || []
            const isOver = dragOverCol === col.id

            return (
              <div
                key={col.id}
                onDragOver={(e) => handleDragOver(e, col.id)}
                onDrop={(e) => handleDrop(e, col.id)}
                className={`flex flex-col h-full rounded-xl border p-4 transition-all duration-300 ${col.bg} ${
                  isOver ? 'ring-2 ring-indigo-500/80 border-transparent shadow-lg shadow-indigo-950/20' : ''
                }`}
              >
                {/* Column Title */}
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800/60 mb-4">
                  <span className={`text-xs font-bold ${col.text}`}>
                    {col.label}
                  </span>
                  <span className="bg-zinc-900 text-zinc-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {columnBugs.length}
                  </span>
                </div>

                {/* Column scrollable content */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  {isBugsLoading ? (
                    <p className="text-center text-xs text-zinc-400 py-4">{t('views.test.bugs.loading')}</p>
                  ) : columnBugs.length === 0 ? (
                    <div className="text-center py-8 text-zinc-700 text-xs border border-dashed border-zinc-800/40 rounded-lg">
                      {t('views.test.bugs.dropHere')}
                    </div>
                  ) : (
                    columnBugs.map((bug) => (
                      <div
                        key={bug.id}
                        draggable={canUpdateBug}
                        onDragStart={canUpdateBug ? (e) => handleDragStart(e, bug.id) : undefined}
                        onClick={() => navigate(`/test/bugs/${bug.id}`)}
                        className={`bg-zinc-950/60 border border-zinc-850 hover:border-zinc-800 p-4 rounded-xl shadow-md ${canUpdateBug ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'} hover:shadow-lg transition-all duration-150 relative group`}
                      >
                        <div className="flex items-center justify-between mb-2.5">
                          <span className="text-[10px] font-bold text-zinc-400 font-mono">
                            #BUG-{bug.id}
                          </span>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded border font-semibold ${getSeverityColor(bug.severity)}`}>
                            {bug.severity}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-zinc-200 line-clamp-2 leading-relaxed">
                          {bug.title}
                        </h4>

                        <div className="flex flex-wrap gap-1 mt-3">
                          {bug.status === BugStatus.REOPENED && (
                            <span className="bg-red-950/30 border border-red-900/50 text-red-400 text-[9px] px-1.5 py-0.2 rounded font-semibold">
                              REOPENED
                            </span>
                          )}
                          <span className={`text-[9px] px-1.5 py-0.2 rounded font-semibold ${getPriorityColor(bug.priority)}`}>
                            {bug.priority}
                          </span>
                        </div>

                        {/* Card Footer Metadata */}
                        <div className="border-t border-zinc-900 mt-3 pt-3 flex items-center justify-between text-[10px] text-zinc-400">
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {bug.assignee?.name ?? t('views.test.bugs.unassigned')}
                          </span>
                          <span>
                            {bug.createdAt ? bug.createdAt.substring(5, 10) : ''}
                          </span>
                        </div>

                        {/* C4 (WCAG 2.1.1): 键盘可达的移动按钮,替代鼠标拖拽以变更状态(受 testcase:update 权限约束) */}
                        {canUpdateBug && (
                          <div className="flex justify-end gap-1 mt-2">
                            <button
                              type="button"
                              className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                              aria-label={t('views.test.bugs.movePrevStatus')}
                              disabled={colIndex === 0}
                              onClick={(e) => {
                                e.stopPropagation()
                                moveBugToAdjacentColumn(bug, -1)
                              }}
                            >
                              <ChevronLeft size={14} />
                            </button>
                            <button
                              type="button"
                              className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                              aria-label={t('views.test.bugs.moveNextStatus')}
                              disabled={colIndex === kanbanColumns.length - 1}
                              onClick={(e) => {
                                e.stopPropagation()
                                moveBugToAdjacentColumn(bug, 1)
                              }}
                            >
                              <ChevronRight size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Bug Create Modal */}
      <Dialog open={createOpen} onOpenChange={(val) => { setCreateOpen(val); if (!val) { setDescriptionScreenshots([]); } }}>
        <DialogContent className="max-w-4xl bg-zinc-950 border border-zinc-800 text-zinc-100 max-h-[90vh] overflow-y-auto shadow-2xl p-6 rounded-xl">
          <DialogHeader className="border-b border-zinc-800/60 pb-4 mb-6">
            <DialogTitle className="text-xl font-bold flex items-center gap-2 text-rose-400">
              <Sparkles className="w-5 h-5 text-rose-500" />
              {t('views.test.bugs.createTitle')}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="bug-title" className="text-sm font-semibold text-zinc-300">{t('views.test.bugs.titleLabel')} <span className="text-red-500">*</span></Label>
                  <Input
                    id="bug-title"
                    placeholder={t('views.test.bugs.titlePlaceholder')}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1.5 w-full bg-zinc-900/40 border-zinc-800 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 rounded-lg text-sm h-10"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="bug-desc" className="text-sm font-semibold text-zinc-300">
                    {t('views.test.bugs.descLabel')} <span className="text-xs text-zinc-400 font-normal">{t('views.test.bugs.descHint')}</span> <span className="text-red-500">*</span>
                  </Label>
                  <div className="flex flex-col gap-2">
                    <textarea
                      id="bug-desc"
                      placeholder={t('views.test.bugs.descPlaceholder')}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      onPaste={handlePasteDescription}
                      className="mt-1.5 w-full h-24 bg-zinc-900/40 border border-zinc-800 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 rounded-lg text-sm p-3 resize-none focus:outline-none text-zinc-200"
                      required={descriptionScreenshots.length === 0}
                    />
                    {/* Screenshots Preview Bar */}
                    {descriptionScreenshots.length > 0 && (
                      <div className="flex flex-wrap gap-2 p-2 bg-zinc-950/45 border border-zinc-850/80 rounded-lg">
                        {descriptionScreenshots.map((url, idx) => (
                          <div key={idx} className="relative group w-16 h-16 rounded-md border border-zinc-800 bg-zinc-900/50 overflow-hidden flex items-center justify-center select-none">
                            <AuthImage
                              src={url}
                              alt={t('views.test.bugs.screenshotAlt', { idx })}
                              className="w-full h-full object-cover cursor-zoom-in"
                              onClick={() => setPreviewUrl(url)}
                            />
                            <button
                              type="button"
                              onClick={() => setDescriptionScreenshots(prev => prev.filter((_, i) => i !== idx))}
                              className="absolute -top-1 -right-1 bg-rose-600 hover:bg-rose-500 text-white rounded-full p-0.5 shadow-md transition-all active:scale-90"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <Label htmlFor="bug-env" className="text-sm font-semibold text-zinc-300">{t('views.test.bugs.envLabel')}</Label>
                  <textarea
                    id="bug-env"
                    placeholder={t('views.test.bugs.envPlaceholder')}
                    value={environment}
                    onChange={(e) => setEnvironment(e.target.value)}
                    className="mt-1.5 w-full h-20 bg-zinc-900/40 border border-zinc-800 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 rounded-lg text-sm p-3 resize-none focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="bug-sev" className="text-sm font-semibold text-zinc-300">{t('views.test.bugs.severityLabel')}</Label>
                    <select
                      id="bug-sev"
                      value={severity}
                      onChange={(e) => setSeverity(SEVERITY_MAP[e.target.value] ?? BugSeverity.MAJOR)}
                      className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 text-sm text-zinc-100 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-none h-10"
                    >
                      <option value={BugSeverity.BLOCKER}>{t('views.test.bugs.severityBlocker')}</option>
                      <option value={BugSeverity.CRITICAL}>{t('views.test.bugs.severityCritical')}</option>
                      <option value={BugSeverity.MAJOR}>{t('views.test.bugs.severityMajor')}</option>
                      <option value={BugSeverity.MINOR}>{t('views.test.bugs.severityMinor')}</option>
                      <option value={BugSeverity.TRIVIAL}>{t('views.test.bugs.severityTrivial')}</option>
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="bug-pri" className="text-sm font-semibold text-zinc-300">{t('views.test.bugs.priorityLabel')}</Label>
                    <select
                      id="bug-pri"
                      value={priority}
                      onChange={(e) => setPriority(PRIORITY_MAP[e.target.value] ?? TestCasePriority.MEDIUM)}
                      className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 text-sm text-zinc-100 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-none h-10"
                    >
                      <option value={TestCasePriority.LOW}>{t('views.test.index.priorityLow')}</option>
                      <option value={TestCasePriority.MEDIUM}>{t('views.test.index.priorityMedium')}</option>
                      <option value={TestCasePriority.HIGH}>{t('views.test.index.priorityHigh')}</option>
                      <option value={TestCasePriority.URGENT}>{t('views.test.index.priorityUrgent')}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="bug-assignee" className="text-sm font-semibold text-zinc-300">{t('views.test.bugs.assigneeLabel')}</Label>
                  <select
                    id="bug-assignee"
                    value={assigneeId || ''}
                    onChange={(e) => setAssigneeId(e.target.value ? Number(e.target.value) : undefined)}
                    className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 text-sm text-zinc-100 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-none h-10"
                  >
                    <option value="">{t('views.test.bugs.assigneePlaceholder')}</option>
                    {members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.realName || member.username}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="bug-expected" className="text-sm font-semibold text-zinc-300">{t('views.test.bugs.expectedLabel')}</Label>
                    <textarea
                      id="bug-expected"
                      placeholder={t('views.test.bugs.expectedPlaceholder')}
                      value={expectedBehavior}
                      onChange={(e) => setExpectedBehavior(e.target.value)}
                      className="mt-1.5 w-full h-20 bg-zinc-900/40 border border-zinc-800 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 rounded-lg text-sm p-2 resize-none focus:outline-none"
                    />
                  </div>
                  <div>
                    <Label htmlFor="bug-actual" className="text-sm font-semibold text-zinc-300">{t('views.test.bugs.actualLabel')}</Label>
                    <textarea
                      id="bug-actual"
                      placeholder={t('views.test.bugs.actualPlaceholder')}
                      value={actualBehavior}
                      onChange={(e) => setActualBehavior(e.target.value)}
                      className="mt-1.5 w-full h-20 bg-zinc-900/40 border border-zinc-800 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 rounded-lg text-sm p-2 resize-none focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Reproduction steps checklist editor */}
            <div className="border-t border-zinc-800/60 pt-6">
              <div className="flex items-center justify-between mb-3">
                <Label className="text-sm font-bold text-zinc-200">{t('views.test.bugs.stepsLabel')}</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addStepInput}
                  className="bg-rose-950/40 hover:bg-rose-900/60 border-rose-900/50 hover:border-rose-800/80 text-rose-300 text-xs flex items-center gap-1 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('views.test.bugs.addStep')}
                </Button>
              </div>

              <div className="space-y-2">
                {stepsInput.map((step, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <span className="w-5 h-5 rounded-full bg-zinc-800 text-zinc-400 text-[10px] font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      placeholder={t('views.test.bugs.stepPlaceholder', { index: idx + 1 })}
                      value={step}
                      onChange={(e) => handleStepChange(idx, e.target.value)}
                      className="flex-1 bg-zinc-900/40 border border-zinc-850 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 rounded-lg text-xs px-3 py-2 outline-none text-zinc-200"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeStepInput(idx)}
                      disabled={stepsInput.length <= 1}
                      className="text-zinc-400 hover:text-rose-400 disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <DialogFooter className="border-t border-zinc-800/60 pt-4 mt-6 flex justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setCreateOpen(false)}
                className="text-zinc-400 hover:text-zinc-200 border border-transparent hover:bg-zinc-900 rounded-lg"
              >
                {t('views.test.bugs.cancel')}
              </Button>
              <Button
                type="submit"
                disabled={createBugMutation.isPending}
                className="bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/25 px-6 rounded-lg transition-all active:scale-95 duration-150"
              >
                {createBugMutation.isPending ? t('views.test.bugs.submitting') : t('views.test.bugs.submit')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Built-in Lightbox Popup */}
      {previewUrl && (
        <div
          className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewUrl(null)}
        >
          <div
            className="relative max-w-5xl max-h-[85vh] bg-zinc-900 border border-zinc-800 p-1.5 rounded-xl flex flex-col shadow-2xl animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewUrl(null)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-zinc-950/80 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="overflow-auto max-h-[80vh] flex items-center justify-center rounded-lg">
              <AuthImage
                src={previewUrl}
                alt={t('views.test.bugs.previewAlt')}
                className="max-w-full max-h-full object-contain"
              />
            </div>
            <div className="text-center py-2 text-xs text-zinc-400">
              {t('views.test.bugs.lightboxHint')}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
