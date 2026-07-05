import React, { useState, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  FileText,
  Search,
  Plus,
  Play,
  Copy,
  Trash2,
  Upload,
  Download,
  Filter,
  CheckCircle2,
  Calendar,
  Users,
  Settings2,
  AlertCircle,
  Layers,
  Activity,
  Bug,
  Info,
  Clock,
  X
} from 'lucide-react'
import { useProjects } from '@/hooks/useProject'
import {
  useTestCases,
  useTestPlans,
  useDeleteTestPlan,
  useDeleteTestCase,
  useBatchDeleteTestCase,
  useCopyTestCase,
  useBatchCopyTestCase,
  useImportTestCases,
  useTestStatistics,
  useBugs,
  useTestCaseExecutions
} from '@/hooks/useTest'
import { TestCase, TestCaseStatus, TestCasePriority, TestCaseType, TestPlan, BugStatus } from '@/types/test'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TestCaseFormModal } from './components/TestCaseFormModal'
import { TestCaseDetailDrawer } from './components/TestCaseDetailDrawer'
import { TestExecutionModal } from './components/TestExecutionModal'
import { TestPlanFormModal } from './components/TestPlanFormModal'
import { BugList } from './bugs'
import { toast } from 'sonner'
import { AuthImage } from '@/components/common/AuthImage'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { useTranslation } from 'react-i18next'

interface ConfirmState {
  open: boolean
  message: string
  action: () => void
  variant?: 'danger' | 'default'
}
import { Can } from '@/components/common/Can'

const FILTER_TYPE_MAP: Record<string, TestCaseType | 'ALL'> = {
  'ALL': 'ALL',
  [TestCaseType.FUNCTIONAL]: TestCaseType.FUNCTIONAL,
  [TestCaseType.PERFORMANCE]: TestCaseType.PERFORMANCE,
  [TestCaseType.SECURITY]: TestCaseType.SECURITY,
  [TestCaseType.UI]: TestCaseType.UI,
  [TestCaseType.INTEGRATION]: TestCaseType.INTEGRATION,
  [TestCaseType.REGRESSION]: TestCaseType.REGRESSION,
  [TestCaseType.ACCEPTANCE]: TestCaseType.ACCEPTANCE,
  [TestCaseType.UNIT]: TestCaseType.UNIT
}

const FILTER_PRIORITY_MAP: Record<string, TestCasePriority | 'ALL'> = {
  'ALL': 'ALL',
  [TestCasePriority.LOW]: TestCasePriority.LOW,
  [TestCasePriority.MEDIUM]: TestCasePriority.MEDIUM,
  [TestCasePriority.HIGH]: TestCasePriority.HIGH,
  [TestCasePriority.URGENT]: TestCasePriority.URGENT
}

const FILTER_STATUS_MAP: Record<string, TestCaseStatus | 'ALL'> = {
  'ALL': 'ALL',
  [TestCaseStatus.DRAFT]: TestCaseStatus.DRAFT,
  [TestCaseStatus.READY]: TestCaseStatus.READY,
  [TestCaseStatus.IN_PROGRESS]: TestCaseStatus.IN_PROGRESS,
  [TestCaseStatus.PASSED]: TestCaseStatus.PASSED,
  [TestCaseStatus.FAILED]: TestCaseStatus.FAILED,
  [TestCaseStatus.BLOCKED]: TestCaseStatus.BLOCKED,
  [TestCaseStatus.SKIPPED]: TestCaseStatus.SKIPPED
}

export function TestCenter() {
  const { t } = useTranslation()
  // Active Project Selection
  const { data: projectsData } = useProjects()
  const projects = useMemo(() => projectsData?.list || [], [projectsData])
  const [selectedProjectId, setSelectedProjectId] = useState<number | ''>('')

  // Resolve current active project
  const activeProjectId = useMemo(() => {
    if (selectedProjectId) return selectedProjectId
    if (projects.length > 0) return projects[0].id
    return ''
  }, [selectedProjectId, projects])

  // Update selection on load
  React.useEffect(() => {
    if (projects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(projects[0].id)
    }
  }, [projects, selectedProjectId])

  // Main UI States
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'schemes'
  const setActiveTab = (tab: string) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev)
      next.set('tab', tab)
      return next
    })
  }

  // Scheme states
  const [schemeEnv, setSchemeEnv] = useState<'testing' | 'staging' | 'uat' | 'prod'>('testing')
  const [schemeConcurrency, setSchemeConcurrency] = useState<number>(4)
  const [schemeRetry, setSchemeRetry] = useState<boolean>(true)
  const [schemeStrategyDesc, setSchemeStrategyDesc] = useState<string>('对所有修改模块进行100%全量功能回归，性能用例于低峰期并发执行。')

  // Results states
  const [historyCaseId, setHistoryCaseId] = useState<number | null>(null)
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false)

  // Image Lightbox preview url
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

  const { data: executions = [], isLoading: isExecutionsLoading } = useTestCaseExecutions(
    historyCaseId || 0,
    !!historyCaseId && historyDrawerOpen
  )

  const [searchKeyword, setSearchKeyword] = useState('')
  const [filterType, setFilterType] = useState<TestCaseType | 'ALL'>('ALL')
  const [filterPriority, setFilterPriority] = useState<TestCasePriority | 'ALL'>('ALL')
  const [filterStatus, setFilterStatus] = useState<TestCaseStatus | 'ALL'>('ALL')
  const [showFilters, setShowFilters] = useState(false)

  // Batch Selection state
  const [selectedCaseIds, setSelectedCaseIds] = useState<number[]>([])

  // Modal & Drawer control states
  const [caseFormOpen, setCaseFormOpen] = useState(false)
  const [selectedCaseForEdit, setSelectedCaseForEdit] = useState<TestCase | undefined>(undefined)
  
  const [caseDrawerOpen, setCaseDrawerOpen] = useState(false)
  const [selectedCaseForDrawer, setSelectedCaseForDrawer] = useState<TestCase | undefined>(undefined)

  const [execModalOpen, setExecModalOpen] = useState(false)
  const [selectedCaseForExec, setSelectedCaseForExec] = useState<TestCase | undefined>(undefined)

  const [planFormOpen, setPlanFormOpen] = useState(false)
  const [selectedPlanForEdit, setSelectedPlanForEdit] = useState<TestPlan | undefined>(undefined)

  const [confirmState, setConfirmState] = useState<ConfirmState>({ open: false, message: '', action: () => {} })

  // Queries
  const { data: casePage, isLoading: isCasesLoading } = useTestCases({
    projectId: activeProjectId ? Number(activeProjectId) : undefined,
    keyword: searchKeyword.trim() || undefined,
    type: filterType === 'ALL' ? undefined : filterType,
    priority: filterPriority === 'ALL' ? undefined : filterPriority,
    status: filterStatus === 'ALL' ? undefined : filterStatus,
    page: 1,
    pageSize: 100
  }, !!activeProjectId)
  const testCases = useMemo(() => casePage?.list ?? [], [casePage?.list])

  // Dynamic scheme grouping from test cases
  const schemes = useMemo(() => {
    const groups: Record<string, {
      moduleName: string;
      cases: TestCase[];
      types: Set<TestCaseType>;
      passed: number;
      failed: number;
      total: number;
      linkedBugsCount: number;
    }> = {}

    testCases.forEach(tc => {
      const modName = tc.moduleName || '未分类模块'
      if (!groups[modName]) {
        groups[modName] = {
          moduleName: modName,
          cases: [],
          types: new Set<TestCaseType>(),
          passed: 0,
          failed: 0,
          total: 0,
          linkedBugsCount: 0
        }
      }
      const g = groups[modName]
      g.cases.push(tc)
      g.types.add(tc.type)
      g.total++
      if (tc.status === TestCaseStatus.PASSED) g.passed++
      if (tc.status === TestCaseStatus.FAILED) g.failed++
      g.linkedBugsCount += tc.linkedBugs?.length ?? 0
    })

    return Object.values(groups).map(g => {
      const passRate = g.total > 0 ? Math.round((g.passed / g.total) * 100) : 0
      return {
        ...g,
        types: Array.from(g.types),
        passRate
      }
    })
  }, [testCases])

  const handleExportSchemeMarkdown = () => {
    if (schemes.length === 0) {
      toast.error(t('toast.test.noModulesForExport'))
      return
    }

    const mdContent = `# 项目测试方案报告

## 1. 基本信息
- **导出环境**: ${schemeEnv.toUpperCase()}
- **用例总数**: ${testCases.length} 个
- **模块总数**: ${schemes.length} 个
- **并发策略**: ${schemeConcurrency} 线程
- **重试机制**: ${schemeRetry ? '失败重试 (3次)' : '不重试'}
- **策略说明**: ${schemeStrategyDesc}

## 2. 模块覆盖详情
${schemes.map(s => `
### 模块: ${s.moduleName}
- **用例总数**: ${s.total} 个
- **通过率**: ${s.passRate}% (通过 ${s.passed} / 失败 ${s.failed})
- **关联缺陷数**: ${s.linkedBugsCount}
- **覆盖类型**: ${s.types.join(', ')}
`).join('\n')}

---
*报告由 ProManage 测试中心系统自动生成*`

    const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `Test_Scheme_${activeProjectId}_${schemeEnv}.md`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success(t('toast.test.schemeExportSuccess'))
  }

  const { data: testPlans = [], isLoading: isPlansLoading } = useTestPlans(
    activeProjectId ? Number(activeProjectId) : 0,
    !!activeProjectId
  )

  const { data: statistics } = useTestStatistics(
    activeProjectId ? Number(activeProjectId) : 0,
    !!activeProjectId
  )

  const { data: bugPage } = useBugs(
    {
      projectId: activeProjectId ? Number(activeProjectId) : undefined,
      page: 1,
      pageSize: 1000
    },
    !!activeProjectId
  )

  // Mutations
  const deleteCaseMutation = useDeleteTestCase(Number(activeProjectId))
  const batchDeleteCaseMutation = useBatchDeleteTestCase(Number(activeProjectId))
  const copyCaseMutation = useCopyTestCase(Number(activeProjectId))
  const batchCopyCaseMutation = useBatchCopyTestCase(Number(activeProjectId))
  const importCasesMutation = useImportTestCases(Number(activeProjectId))
  const deletePlanMutation = useDeleteTestPlan(Number(activeProjectId))

  // Table select operations
  const handleSelectCase = (id: number) => {
    setSelectedCaseIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    )
  }

  const handleSelectAllCases = () => {
    if (selectedCaseIds.length === testCases.length) {
      setSelectedCaseIds([])
    } else {
      setSelectedCaseIds(testCases.map(c => c.id))
    }
  }

  // Import file handler
  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!activeProjectId) {
      toast.error(t('toast.test.selectValidProject'))
      return
    }
    await importCasesMutation.mutateAsync(file)
    e.target.value = '' // Reset
  }

  // Export handler
  const handleExportTestCases = () => {
    // Generate a quick CSV client-side since backend blobs can be flaky on memory drivers
    if (testCases.length === 0) {
      toast.error(t('toast.test.noCasesForExport'))
      return
    }

    const headers = ['ID', '标题', '描述', '类型', '优先级', '状态', '前置条件', '测试数据']
    const rows = testCases.map(c => [
      c.id,
      c.title,
      c.description || '',
      c.type,
      c.priority,
      c.status,
      c.preconditions || '',
      c.testData || ''
    ])

    const csvContent = 'data:text/csv;charset=utf-8,\ufeff' 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))].join('\n')
    
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `TestCase_Export_Project_${activeProjectId}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success(t('toast.test.csvExportSuccess'))
  }

  // Row operations
  const handleExecute = (e: React.MouseEvent, tc: TestCase) => {
    e.stopPropagation()
    setSelectedCaseForExec(tc)
    setExecModalOpen(true)
  }

  const handleDetail = (tc: TestCase) => {
    setSelectedCaseForDrawer(tc)
    setCaseDrawerOpen(true)
  }

  const handleEditCase = (e: React.MouseEvent, tc: TestCase) => {
    e.stopPropagation()
    setSelectedCaseForEdit(tc)
    setCaseFormOpen(true)
  }

  const handleCopyCase = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation()
    await copyCaseMutation.mutateAsync(id)
  }

  const handleDeleteCase = (e: React.MouseEvent, id: number) => {
    e.stopPropagation()
    setConfirmState({
      open: true,
      message: '您确定要删除此测试用例吗？删除后将无法恢复。',
      action: () => { void deleteCaseMutation.mutateAsync(id) },
      variant: 'danger',
    })
  }

  const handleBatchCopy = async () => {
    if (selectedCaseIds.length === 0) return
    await batchCopyCaseMutation.mutateAsync(selectedCaseIds)
    setSelectedCaseIds([])
  }

  const handleBatchDelete = () => {
    if (selectedCaseIds.length === 0) return
    setConfirmState({
      open: true,
      message: `您确定要批量删除这 ${selectedCaseIds.length} 个测试用例吗？删除后将无法恢复。`,
      action: () => {
        batchDeleteCaseMutation.mutateAsync(selectedCaseIds).then(() => setSelectedCaseIds([]))
      },
      variant: 'danger',
    })
  }

  // Plan operations
  const handleEditPlan = (e: React.MouseEvent, plan: TestPlan) => {
    e.stopPropagation()
    setSelectedPlanForEdit(plan)
    setPlanFormOpen(true)
  }

  const handleDeletePlan = (e: React.MouseEvent, id: number) => {
    e.stopPropagation()
    setConfirmState({
      open: true,
      message: '您确定要删除这个测试计划吗？删除后将无法恢复。',
      action: () => { void deletePlanMutation.mutateAsync(id) },
      variant: 'danger',
    })
  }

  // Statistics calculation fallbacks
  const statsSummary = useMemo(() => {
    const baseStats = statistics

    const bugs = bugPage?.list ?? []
    const bugTotal = bugs.length
    const bugOpen = bugs.filter(b => b.status === BugStatus.OPEN).length
    const bugInProgress = bugs.filter(b => b.status === BugStatus.IN_PROGRESS).length
    const bugResolved = bugs.filter(b => b.status === BugStatus.RESOLVED).length
    const bugClosed = bugs.filter(b => b.status === BugStatus.CLOSED).length
    const bugReopened = bugs.filter(b => b.status === BugStatus.REOPENED).length

    if (baseStats) {
      const rawPassRate = baseStats.testCaseStats?.passRate ?? 0
      const calibratedPassRate = Math.min(100, rawPassRate)

      let updatedStats = {
        ...baseStats,
        testCaseStats: baseStats.testCaseStats ? {
          ...baseStats.testCaseStats,
          passRate: calibratedPassRate
        } : undefined
      }

      if (updatedStats.bugStats?.total === 0 && bugTotal > 0) {
        updatedStats = {
          ...updatedStats,
          bugStats: {
            ...updatedStats.bugStats,
            total: bugTotal,
            open: bugOpen,
            inProgress: bugInProgress,
            resolved: bugResolved,
            closed: bugClosed,
            reopened: bugReopened
          }
        }
      }
      return updatedStats
    }

    // Client-side fallback computation with deduplication
    const seen = new Set<number>()
    const uniqueCases = testCases.filter(c => {
      if (seen.has(c.id)) return false
      seen.add(c.id)
      return true
    })
    const total = uniqueCases.length
    const passed = uniqueCases.filter(c => c.status === TestCaseStatus.PASSED).length
    const failed = uniqueCases.filter(c => c.status === TestCaseStatus.FAILED).length
    const blocked = uniqueCases.filter(c => c.status === TestCaseStatus.BLOCKED).length
    const skipped = uniqueCases.filter(c => c.status === TestCaseStatus.SKIPPED).length
    const passRate = total > 0 ? Math.min(100, Math.round((passed / total) * 100)) : 0

    return {
      testCaseStats: { total, draft: 0, ready: total, passed, failed, blocked, skipped, passRate },
      bugStats: {
        total: bugTotal,
        open: bugOpen,
        inProgress: bugInProgress,
        resolved: bugResolved,
        closed: bugClosed,
        reopened: bugReopened,
        byPriority: { critical: 0, high: 0, medium: 0, low: 0 },
        bySeverity: { blocker: 0, critical: 0, major: 0, minor: 0, trivial: 0 }
      },
      executionStats: { totalExecutions: 0, recentExecutions: [], passRate: 0, avgDuration: 0 },
      testPlanStats: { total: testPlans.length, planning: 0, inProgress: testPlans.length, completed: 0, cancelled: 0 }
    }
  }, [statistics, testCases, testPlans, bugPage])

  return (
    <div className="space-y-6">
      
      {/* Top Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100 flex items-center gap-2">
            测试中心
            <span className="text-xs font-normal text-indigo-400 bg-indigo-950/40 border border-indigo-900/60 px-2 py-0.5 rounded-full">
              Test Center
            </span>
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            设计测试用例、执行测试任务、创建测试计划及缺陷闭环追溯
          </p>
        </div>

        {/* Project Selector dropdown */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-400 font-semibold whitespace-nowrap">当前项目:</span>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value ? Number(e.target.value) : '')}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 text-sm text-zinc-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
          >
            {projects.map((proj) => (
              <option key={proj.id} value={proj.id}>
                {proj.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="bg-zinc-900/30 backdrop-blur-md border border-zinc-800/60 rounded-xl p-5 shadow-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-zinc-400 font-semibold">用例总数</span>
            <h3 className="text-2xl font-bold text-zinc-100">
              {statsSummary.testCaseStats.total}
            </h3>
            <div className="text-[10px] text-zinc-400">
              通过 {statsSummary.testCaseStats.passed} | 失败 {statsSummary.testCaseStats.failed}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-indigo-950/40 border border-indigo-900/30 text-indigo-400">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-zinc-900/30 backdrop-blur-md border border-zinc-800/60 rounded-xl p-5 shadow-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-zinc-400 font-semibold">用例通过率</span>
            <h3 className="text-2xl font-bold text-emerald-400">
              {statsSummary.testCaseStats.passRate}%
            </h3>
            <div className="w-24 bg-zinc-850 h-1.5 rounded-full overflow-hidden mt-1.5">
              <div
                className="bg-emerald-500 h-full rounded-full"
                style={{ width: `${statsSummary.testCaseStats.passRate}%` }}
              />
            </div>
          </div>
          <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-900/30 text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-zinc-900/30 backdrop-blur-md border border-zinc-800/60 rounded-xl p-5 shadow-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-zinc-400 font-semibold">遗留 Bug 数</span>
            <h3 className="text-2xl font-bold text-rose-400">
              {statsSummary.bugStats.total}
            </h3>
            <div className="text-[10px] text-zinc-400">
              活跃 {statsSummary.bugStats.open + statsSummary.bugStats.inProgress} | 已解决 {statsSummary.bugStats.resolved}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-900/30 text-rose-400">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-zinc-900/30 backdrop-blur-md border border-zinc-800/60 rounded-xl p-5 shadow-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-zinc-400 font-semibold">计划执行率</span>
            <h3 className="text-2xl font-bold text-zinc-100">
              {statsSummary.testPlanStats.total} <span className="text-xs text-zinc-400 font-normal">个计划</span>
            </h3>
            <div className="text-[10px] text-zinc-400">
              已完成 {statsSummary.testPlanStats.completed} | 进行中 {statsSummary.testPlanStats.inProgress}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-indigo-950/40 border border-indigo-900/30 text-indigo-400">
            <Settings2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-zinc-800">
        <button
          onClick={() => setActiveTab('schemes')}
          className={`py-3 px-6 font-semibold text-sm border-b-2 transition-all outline-none ${
            activeTab === 'schemes' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-zinc-400 hover:text-zinc-300'
          }`}
        >
          测试方案
        </button>
        <button
          onClick={() => setActiveTab('plans')}
          className={`py-3 px-6 font-semibold text-sm border-b-2 transition-all outline-none ${
            activeTab === 'plans' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-zinc-400 hover:text-zinc-300'
          }`}
        >
          测试计划
        </button>
        <button
          onClick={() => setActiveTab('cases')}
          className={`py-3 px-6 font-semibold text-sm border-b-2 transition-all outline-none ${
            activeTab === 'cases' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-zinc-400 hover:text-zinc-300'
          }`}
        >
          测试用例
        </button>
        <button
          onClick={() => setActiveTab('results')}
          className={`py-3 px-6 font-semibold text-sm border-b-2 transition-all outline-none ${
            activeTab === 'results' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-zinc-400 hover:text-zinc-300'
          }`}
        >
          测试报告
        </button>
        <button
          onClick={() => setActiveTab('bugs')}
          className={`py-3 px-6 font-semibold text-sm border-b-2 transition-all outline-none ${
            activeTab === 'bugs' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-zinc-400 hover:text-zinc-300'
          }`}
        >
          测试缺陷
        </button>
      </div>

      {/* ── Tab Content ── */}

      {activeTab === 'cases' && (
        <div className="space-y-4">
          {/* Controls toolbar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            
            {/* Search and Filters */}
            <div className="flex items-center gap-3 flex-1 max-w-lg">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                <Input
                  placeholder="搜索用例标题/模块..."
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

            {/* Actions */}
            <div className="flex items-center gap-3 flex-wrap">
              {/* Batch Actions */}
              {selectedCaseIds.length > 0 && (
                <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-lg text-xs animate-in fade-in duration-200">
                  <span className="text-zinc-400">已选 {selectedCaseIds.length} 项:</span>
                  <Can permission="testcase:create" fallback={<span className="text-zinc-400">无权限</span>}>
                    <button onClick={handleBatchCopy} className="text-indigo-400 hover:text-indigo-300 font-semibold">
                      批量复制
                    </button>
                  </Can>
                  <span className="text-zinc-700">|</span>
                  <Can permission="testcase:delete" fallback={<span className="text-zinc-400">无权限</span>}>
                    <button onClick={handleBatchDelete} className="text-rose-400 hover:text-rose-300 font-semibold">
                      批量删除
                    </button>
                  </Can>
                </div>
              )}

              {/* Import Upload Input */}
              <div className="relative">
                <Input
                  type="file"
                  id="csv-import"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleImportFileChange}
                  className="hidden"
                />
                <Can permission="testcase:create" fallback={null}>
                  <Button
                    variant="outline"
                    onClick={() => document.getElementById('csv-import')?.click()}
                    className="bg-zinc-900/40 hover:bg-zinc-900 border-zinc-800 hover:border-zinc-700 text-zinc-300 text-sm flex items-center gap-1.5 rounded-lg"
                  >
                    <Upload className="w-4 h-4" />
                    导入用例
                  </Button>
                </Can>
              </div>

              <Button
                variant="outline"
                onClick={handleExportTestCases}
                className="bg-zinc-900/40 hover:bg-zinc-900 border-zinc-800 hover:border-zinc-700 text-zinc-300 text-sm flex items-center gap-1.5 rounded-lg"
              >
                <Download className="w-4 h-4" />
                导出用例
              </Button>

              <Can permission="testcase:create" fallback={null}>
                <Button
                  onClick={() => {
                    setSelectedCaseForEdit(undefined)
                    setCaseFormOpen(true)
                  }}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 text-sm flex items-center gap-1 rounded-lg"
                >
                  <Plus className="w-4 h-4" />
                  新建用例
                </Button>
              </Can>
            </div>

          </div>

          {/* Advanced Filters Panel */}
          {showFilters && (
            <div className="bg-zinc-900/35 border border-zinc-800/80 p-4 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-4 animate-in slide-in-from-top-2 duration-200">
              <div>
                <Label className="text-xs text-zinc-400">用例类型</Label>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(FILTER_TYPE_MAP[e.target.value] ?? 'ALL')}
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 outline-none"
                >
                  <option value="ALL">全部类型</option>
                  <option value={TestCaseType.FUNCTIONAL}>功能测试</option>
                  <option value={TestCaseType.UI}>UI 界面测试</option>
                  <option value={TestCaseType.PERFORMANCE}>性能测试</option>
                  <option value={TestCaseType.SECURITY}>安全测试</option>
                </select>
              </div>

              <div>
                <Label className="text-xs text-zinc-400">优先级</Label>
                <select
                  value={filterPriority}
                  onChange={(e) => setFilterPriority(FILTER_PRIORITY_MAP[e.target.value] ?? 'ALL')}
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 outline-none"
                >
                  <option value="ALL">全部优先级</option>
                  <option value={TestCasePriority.LOW}>Low 低</option>
                  <option value={TestCasePriority.MEDIUM}>Medium 中</option>
                  <option value={TestCasePriority.HIGH}>High 高</option>
                  <option value={TestCasePriority.URGENT}>Urgent 紧急</option>
                </select>
              </div>

              <div>
                <Label className="text-xs text-zinc-400">执行状态</Label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(FILTER_STATUS_MAP[e.target.value] ?? 'ALL')}
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 outline-none"
                >
                  <option value="ALL">全部状态</option>
                  <option value={TestCaseStatus.DRAFT}>DRAFT 草稿</option>
                  <option value={TestCaseStatus.READY}>READY 待执行</option>
                  <option value={TestCaseStatus.PASSED}>PASSED 通过</option>
                  <option value={TestCaseStatus.FAILED}>FAILED 失败</option>
                  <option value={TestCaseStatus.BLOCKED}>BLOCKED 阻塞</option>
                </select>
              </div>
            </div>
          )}

          {/* Test Case Table List */}
          <div className="bg-zinc-900/20 border border-zinc-850 rounded-xl overflow-hidden shadow-xl">
            {isCasesLoading ? (
              <p className="text-center text-zinc-400 text-sm py-12">正在加载测试用例...</p>
            ) : testCases.length === 0 ? (
              <div className="text-center py-16 text-zinc-400">
                <FileText className="w-10 h-10 mx-auto mb-3 text-zinc-700" />
                <p className="text-sm">暂无测试用例，开始新建一个吧！</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-850 bg-zinc-900/40 text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                      <th className="py-4 px-4 w-12 text-center">
                        <input
                          type="checkbox"
                          checked={selectedCaseIds.length === testCases.length}
                          onChange={handleSelectAllCases}
                          className="w-4 h-4 accent-indigo-600 rounded bg-zinc-950 border-zinc-800 text-indigo-600"
                        />
                      </th>
                      <th className="py-4 px-3 w-16">ID</th>
                      <th className="py-4 px-3">用例标题</th>
                      <th className="py-4 px-3 w-32">优先级</th>
                      <th className="py-4 px-3 w-32">执行状态</th>
                      <th className="py-4 px-3 w-28">类型</th>
                      <th className="py-4 px-3 w-40">负责人</th>
                      <th className="py-4 px-4 w-44 text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850 text-sm text-zinc-300">
                    {testCases.map((tc) => {
                      const isSelected = selectedCaseIds.includes(tc.id)
                      return (
                        <tr
                          key={tc.id}
                          onClick={() => handleDetail(tc)}
                          className={`hover:bg-zinc-900/30 cursor-pointer transition-colors duration-150 ${
                            isSelected ? 'bg-indigo-950/5' : ''
                          }`}
                        >
                          <td className="py-3.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleSelectCase(tc.id)}
                              className="w-4 h-4 accent-indigo-600 rounded bg-zinc-950 border-zinc-800 text-indigo-600"
                            />
                          </td>
                          <td className="py-3.5 px-3 font-mono text-xs text-zinc-400">
                            #{tc.id}
                          </td>
                          <td className="py-3.5 px-3 font-bold text-zinc-200">
                            <div>
                              <span>{tc.title}</span>
                              {tc.moduleName && (
                                <span className="ml-2 inline-block text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-850 font-normal">
                                  {tc.moduleName}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                              tc.priority === TestCasePriority.URGENT ? 'text-red-400 bg-red-950/30' :
                              tc.priority === TestCasePriority.HIGH ? 'text-orange-400 bg-orange-950/30' :
                              tc.priority === TestCasePriority.MEDIUM ? 'text-blue-400 bg-blue-950/30' :
                              'text-zinc-400 bg-zinc-800'
                            }`}>
                              {tc.priority}
                            </span>
                          </td>
                          <td className="py-3.5 px-3">
                            <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                              tc.status === TestCaseStatus.PASSED ? 'text-emerald-400 bg-emerald-950/30' :
                              tc.status === TestCaseStatus.FAILED ? 'text-rose-400 bg-rose-950/30' :
                              tc.status === TestCaseStatus.BLOCKED ? 'text-amber-400 bg-amber-950/30' :
                              'text-zinc-400 bg-zinc-800'
                            }`}>
                              {tc.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-zinc-400 text-xs">
                            {tc.type}
                          </td>
                          <td className="py-3.5 px-3 text-zinc-400">
                            {tc.assignee?.name ?? '-'}
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-1.5" onClick={(e) => e.stopPropagation()}>
                            <Can permission="testcase:execute" fallback={null}>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={(e) => handleExecute(e, tc)}
                                className="h-8 px-2.5 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-950/30 rounded-md text-xs"
                              >
                                <Play className="w-3.5 h-3.5 mr-0.5 fill-indigo-400/20" />
                                执行
                              </Button>
                            </Can>
                            <Can permission="testcase:update" fallback={null}>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={(e) => handleEditCase(e, tc)}
                                className="h-8 px-2.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-md text-xs"
                              >
                                编辑
                              </Button>
                            </Can>
                            <Can permission="testcase:create" fallback={null}>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={(e) => handleCopyCase(e, tc.id)}
                                className="h-8 w-8 p-0 text-zinc-400 hover:text-zinc-300 rounded-md flex items-center justify-center"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </Button>
                            </Can>
                            <Can permission="testcase:delete" fallback={null}>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={(e) => handleDeleteCase(e, tc.id)}
                                className="h-8 w-8 p-0 text-zinc-400 hover:text-rose-400 rounded-md flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </Can>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'plans' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-zinc-200">
              测试计划列表 ({testPlans.length})
            </h3>
            <Button
              onClick={() => {
                setSelectedPlanForEdit(undefined)
                setPlanFormOpen(true)
              }}
              className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 text-sm flex items-center gap-1 rounded-lg"
            >
              <Plus className="w-4 h-4" />
              创建计划
            </Button>
          </div>

          {isPlansLoading ? (
            <p className="text-center text-zinc-400 text-sm py-12">正在加载测试计划...</p>
          ) : testPlans.length === 0 ? (
            <div className="text-center py-16 text-zinc-400 border border-dashed border-zinc-800 rounded-xl bg-zinc-950/20">
              <Calendar className="w-10 h-10 mx-auto mb-3 text-zinc-700" />
              <p className="text-sm">暂无测试计划，赶快规划一个吧！</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {testPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="bg-zinc-900/30 backdrop-blur-md border border-zinc-800/60 hover:border-zinc-700/80 rounded-xl p-5 shadow-xl transition-all duration-200 relative group flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h4 className="font-bold text-zinc-200 text-base leading-snug group-hover:text-white transition-colors">
                          {plan.name}
                        </h4>
                        <span className={`inline-block text-[10px] font-semibold mt-1.5 px-2 py-0.5 rounded border ${
                          plan.status === 'completed' ? 'text-emerald-400 bg-emerald-950/30 border-emerald-900/50' :
                          plan.status === 'in_progress' ? 'text-indigo-400 bg-indigo-950/30 border-indigo-900/50' :
                          'text-zinc-400 bg-zinc-800/30 border-zinc-700/50'
                        }`}>
                          {plan.status === 'completed' ? '已完成' :
                           plan.status === 'in_progress' ? '进行中' :
                           plan.status === 'cancelled' ? '已取消' : '规划中'}
                        </span>
                      </div>
                      
                      {/* Plan edit/delete actions */}
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => handleEditPlan(e, plan)}
                          className="p-1.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded"
                        >
                          <Settings2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDeletePlan(e, plan.id)}
                          className="p-1.5 text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-zinc-400 text-xs leading-relaxed line-clamp-2">
                      {plan.description || '暂无详细描述'}
                    </p>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-zinc-400 font-semibold">
                        <span>测试执行进度</span>
                        <span className="text-indigo-400">{plan.progress}%</span>
                      </div>
                      <div className="w-full bg-zinc-850 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-indigo-500 h-full rounded-full transition-all duration-300"
                          style={{ width: `${plan.progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Results details */}
                    <div className="grid grid-cols-4 gap-2 pt-2 text-center text-[10px] font-semibold">
                      <div className="bg-emerald-950/25 border border-emerald-900/40 p-1.5 rounded-lg text-emerald-300">
                        <div>{plan.passedCount}</div>
                        <div className="text-zinc-400 scale-90">通过</div>
                      </div>
                      <div className="bg-rose-950/25 border border-rose-900/40 p-1.5 rounded-lg text-rose-300">
                        <div>{plan.failedCount}</div>
                        <div className="text-zinc-400 scale-90">失败</div>
                      </div>
                      <div className="bg-amber-950/25 border border-amber-900/40 p-1.5 rounded-lg text-amber-300">
                        <div>{plan.blockedCount}</div>
                        <div className="text-zinc-400 scale-90">阻塞</div>
                      </div>
                      <div className="bg-zinc-900/40 border border-zinc-850 p-1.5 rounded-lg text-zinc-400">
                        <div>{plan.testCaseCount}</div>
                        <div className="text-zinc-400 scale-90">用例数</div>
                      </div>
                    </div>
                  </div>

                  {/* Plan Footer Metadata */}
                  <div className="border-t border-zinc-850/60 pt-4 mt-4 flex items-center justify-between text-xs text-zinc-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {plan.startDate.substring(5, 10)} 至 {plan.endDate.substring(5, 10)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {plan.members?.length ?? 0} 人参与
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── New Tabs Content ── */}

      {/* 测试方案 (Test Schemes) Tab */}
      {activeTab === 'schemes' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-850 pb-4">
            <div>
              <h3 className="text-lg font-bold text-zinc-200 flex items-center gap-2">
                测试方案设计与覆盖度分析
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                根据测试用例库按模块与测试类型动态生成的方案，支持参数配置和文档导出
              </p>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={schemeEnv}
                onChange={(e) => {
                  const val = e.target.value
                  if (val === 'testing' || val === 'staging' || val === 'uat' || val === 'prod') {
                    setSchemeEnv(val)
                  }
                }}
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none"
              >
                <option value="testing">Testing (开发测试环境)</option>
                <option value="staging">Staging (预发布环境)</option>
                <option value="uat">UAT (用户验收环境)</option>
                <option value="prod">Production (生产镜像环境)</option>
              </select>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportSchemeMarkdown}
                className="bg-zinc-900/40 hover:bg-zinc-900 border-zinc-800 text-zinc-300 text-xs flex items-center gap-1.5 rounded-lg"
              >
                <Download className="w-3.5 h-3.5" />
                导出方案 (Markdown)
              </Button>
            </div>
          </div>

          {schemes.length === 0 ? (
            <div className="text-center py-16 text-zinc-400 border border-dashed border-zinc-800 rounded-xl bg-zinc-950/20">
              <Layers className="w-10 h-10 mx-auto mb-3 text-zinc-700" />
              <p className="text-sm">暂无模块用例，无法生成方案。</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Modules List */}
              <div className="lg:col-span-2 space-y-4">
                <h4 className="text-sm font-semibold text-zinc-400">方案模块构成 ({schemes.length})</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {schemes.map((scheme, idx) => (
                    <div
                      key={idx}
                      className="bg-zinc-900/30 backdrop-blur-md border border-zinc-800/60 rounded-xl p-5 shadow-xl flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between">
                          <h5 className="font-bold text-zinc-200 text-base">{scheme.moduleName}</h5>
                          <span className="text-xs text-zinc-400 bg-zinc-800/80 px-2 py-0.5 rounded border border-zinc-750 font-normal">
                            {scheme.total} 个用例
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {scheme.types.map((t, tid) => (
                            <span key={tid} className="text-[10px] bg-indigo-950/40 text-indigo-400 border border-indigo-900/60 px-1.5 py-0.2 rounded font-normal">
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-[10px] text-zinc-400 font-semibold">
                          <span>通过率</span>
                          <span className="text-emerald-400">{scheme.passRate}%</span>
                        </div>
                        <div className="w-full bg-zinc-850 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                            style={{ width: `${scheme.passRate}%` }}
                          />
                        </div>
                      </div>

                      <div className="border-t border-zinc-850/60 pt-3 mt-1 flex items-center justify-between text-xs text-zinc-400">
                        <span className="flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 text-zinc-650" />
                          关联 Bug: {scheme.linkedBugsCount}
                        </span>
                        <span className="text-[10px] text-zinc-400">
                          策略: 自动回归
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Settings Panel */}
              <div className="bg-zinc-900/20 border border-zinc-800 rounded-xl p-5 space-y-5">
                <h4 className="text-sm font-bold text-zinc-200 flex items-center gap-1.5">
                  <Settings2 className="w-4 h-4 text-indigo-400" />
                  执行策略配置
                </h4>

                <div className="space-y-4 text-xs">
                  <div className="space-y-2">
                    <Label className="text-zinc-400">并发线程数</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={schemeConcurrency}
                        onChange={(e) => setSchemeConcurrency(Number(e.target.value))}
                        className="w-full h-1 bg-zinc-850 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                      />
                      <span className="text-zinc-200 font-mono w-4 text-right">{schemeConcurrency}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between py-2 border-y border-zinc-850">
                    <Label className="text-zinc-400 cursor-pointer" htmlFor="retry-toggle">
                      失败用例自动重试 (3次)
                    </Label>
                    <input
                      id="retry-toggle"
                      type="checkbox"
                      checked={schemeRetry}
                      onChange={(e) => setSchemeRetry(e.target.checked)}
                      className="w-4 h-4 accent-indigo-600 rounded bg-zinc-950 border-zinc-850 text-indigo-600"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-zinc-400">执行策略说明</Label>
                    <textarea
                      value={schemeStrategyDesc}
                      onChange={(e) => setSchemeStrategyDesc(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none h-24 resize-none leading-relaxed"
                    />
                  </div>

                  <div className="bg-zinc-900/60 rounded-lg p-3.5 border border-zinc-850 space-y-2">
                    <div className="flex items-center gap-1.5 text-zinc-300 font-semibold">
                      <Info className="w-3.5 h-3.5 text-indigo-400" />
                      覆盖摘要
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      当前方案在 <span className="text-zinc-300 font-semibold">{schemeEnv.toUpperCase()}</span> 环境下，共覆盖了 <span className="text-zinc-300 font-semibold">{schemes.length}</span> 个模块及 <span className="text-zinc-300 font-semibold">{testCases.length}</span> 个测试用例。执行策略为：{schemeConcurrency}线程并发执行，且{schemeRetry ? '开启' : '关闭'}失败自动重试机制。
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 测试结果 (Test Results) Tab */}
      {activeTab === 'results' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-850 pb-4">
            <div>
              <h3 className="text-lg font-bold text-zinc-200">
                测试结果与执行历史
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                扁平化追踪每个用例的执行记录、最终状态及完整执行轨迹
              </p>
            </div>
          </div>

          <div className="bg-zinc-900/20 border border-zinc-850 rounded-xl overflow-hidden shadow-xl">
            {isCasesLoading ? (
              <p className="text-center text-zinc-400 text-sm py-12">正在加载测试结果...</p>
            ) : testCases.length === 0 ? (
              <div className="text-center py-16 text-zinc-400">
                <Activity className="w-10 h-10 mx-auto mb-3 text-zinc-700" />
                <p className="text-sm">暂无测试用例，无法展示结果数据。</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-850 bg-zinc-900/40 text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                      <th className="py-4 px-4 w-16 text-center">ID</th>
                      <th className="py-4 px-3">用例标题</th>
                      <th className="py-4 px-3 w-36">模块</th>
                      <th className="py-4 px-3 w-28 text-center">执行总次数</th>
                      <th className="py-4 px-3 w-24 text-center text-emerald-400">通过数</th>
                      <th className="py-4 px-3 w-24 text-center text-rose-400">失败数</th>
                      <th className="py-4 px-3 w-32 text-center">最新状态</th>
                      <th className="py-4 px-3 w-44">最后执行时间</th>
                      <th className="py-4 px-4 w-44 text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850 text-sm text-zinc-300">
                    {testCases.map((tc) => (
                      <tr key={tc.id} className="hover:bg-zinc-900/30 transition-colors duration-150">
                        <td className="py-3.5 px-4 text-center font-mono text-xs text-zinc-400">
                          #{tc.id}
                        </td>
                        <td className="py-3.5 px-3 font-bold text-zinc-200">
                          {tc.title}
                        </td>
                        <td className="py-3.5 px-3 text-xs text-zinc-400">
                          {tc.moduleName || '-'}
                        </td>
                        <td className="py-3.5 px-3 text-center font-mono text-zinc-300">
                          {tc.executionCount || 0}
                        </td>
                        <td className="py-3.5 px-3 text-center font-mono text-emerald-400/90">
                          {tc.passedCount || 0}
                        </td>
                        <td className="py-3.5 px-3 text-center font-mono text-rose-400/90">
                          {tc.failedCount || 0}
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                            tc.status === TestCaseStatus.PASSED ? 'text-emerald-400 bg-emerald-950/30' :
                            tc.status === TestCaseStatus.FAILED ? 'text-rose-400 bg-rose-950/30' :
                            tc.status === TestCaseStatus.BLOCKED ? 'text-amber-400 bg-amber-950/30' :
                            tc.status === TestCaseStatus.SKIPPED ? 'text-zinc-400 bg-zinc-800' :
                            'text-zinc-400 bg-zinc-900 border border-zinc-850'
                          }`}>
                            {tc.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-zinc-400 font-mono">
                          {tc.lastExecutionTime ? new Date(tc.lastExecutionTime).toLocaleString() : '-'}
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-1.5" onClick={(e) => e.stopPropagation()}>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={(e) => handleExecute(e, tc)}
                            className="h-8 px-2.5 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-950/30 rounded-md text-xs"
                          >
                            <Play className="w-3.5 h-3.5 mr-0.5 fill-indigo-400/20" />
                            快捷执行
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setHistoryCaseId(tc.id)
                              setHistoryDrawerOpen(true)
                            }}
                            className="h-8 px-2.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-md text-xs"
                          >
                            <Clock className="w-3.5 h-3.5 mr-0.5" />
                            执行历史
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 缺陷看板 (Bugs Kanban) Tab */}
      {activeTab === 'bugs' && (
        <div className="animate-in fade-in duration-200">
          <BugList projectId={Number(activeProjectId)} showHeader={false} />
        </div>
      )}

      {/* ── Supporting Modals and Drawers ── */}

      {/* Case Create / Edit Modal */}
      {activeProjectId && (
        <TestCaseFormModal
          open={caseFormOpen}
          onClose={() => setCaseFormOpen(false)}
          projectId={Number(activeProjectId)}
          testCase={selectedCaseForEdit}
        />
      )}

      {/* Case Details Drawer */}
      {activeProjectId && selectedCaseForDrawer && (
        <TestCaseDetailDrawer
          open={caseDrawerOpen}
          onClose={() => {
            setCaseDrawerOpen(false)
            setSelectedCaseForDrawer(undefined)
          }}
          projectId={Number(activeProjectId)}
          testCase={selectedCaseForDrawer}
        />
      )}

      {/* Case Execution Modal */}
      {activeProjectId && selectedCaseForExec && (
        <TestExecutionModal
          open={execModalOpen}
          onClose={() => {
            setExecModalOpen(false)
            setSelectedCaseForExec(undefined)
          }}
          projectId={Number(activeProjectId)}
          testCase={selectedCaseForExec}
        />
      )}

      {/* Plan Create / Edit Modal */}
      {activeProjectId && (
        <TestPlanFormModal
          open={planFormOpen}
          onClose={() => setPlanFormOpen(false)}
          projectId={Number(activeProjectId)}
          testPlan={selectedPlanForEdit}
        />
      )}

      {/* Test Execution History Drawer */}
      {historyDrawerOpen && historyCaseId && (
        <div className="fixed inset-y-0 right-0 w-full md:w-[500px] bg-zinc-950 border-l border-zinc-800 shadow-2xl z-50 flex flex-col animate-in slide-in-from-right duration-200">
          {/* Header */}
          <div className="p-6 border-b border-zinc-850 flex items-center justify-between bg-zinc-900/40">
            <div>
              <h3 className="text-base font-bold text-zinc-100 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-indigo-400" />
                用例 #{historyCaseId} 执行记录
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                查看该测试用例的历史执行日志及结果细节
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setHistoryDrawerOpen(false)
                setHistoryCaseId(null)
              }}
              className="text-zinc-400 hover:text-zinc-200"
            >
              关闭
            </Button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {isExecutionsLoading ? (
              <p className="text-center text-zinc-400 text-sm py-12">正在加载历史记录...</p>
            ) : executions.length === 0 ? (
              <div className="text-center py-16 text-zinc-400">
                <Activity className="w-8 h-8 mx-auto mb-3 text-zinc-700" />
                <p className="text-xs">该用例暂未执行过，点击列表中的 “快捷执行” 即可录入结果。</p>
              </div>
            ) : (
              <div className="relative border-l border-zinc-850 ml-3.5 pl-6 space-y-6">
                {executions.map((exec) => (
                  <div key={exec.id} className="relative group">
                    {/* Circle badge on timeline */}
                    <div className={`absolute -left-[31px] top-1 w-5 h-5 rounded-full border-2 bg-zinc-950 flex items-center justify-center text-[10px] font-bold ${
                      exec.status === 'PASSED' ? 'border-emerald-500 text-emerald-400' :
                      exec.status === 'FAILED' ? 'border-rose-500 text-rose-400' :
                      exec.status === 'BLOCKED' ? 'border-amber-500 text-amber-400' :
                      'border-zinc-500 text-zinc-400'
                    }`}>
                      {exec.status[0]}
                    </div>

                    <div className="bg-zinc-900/40 border border-zinc-850 rounded-xl p-4 space-y-3 hover:border-zinc-800 transition-colors">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-zinc-300 flex items-center gap-1">
                          执行者: {exec.executor?.name || '未知'}
                        </span>
                        <span className="text-zinc-400 font-mono">
                          {new Date(exec.executedAt).toLocaleString()}
                        </span>
                      </div>

                      {exec.environment && (
                        <div className="text-[10px] text-zinc-400 flex items-center gap-1">
                          <span className="bg-zinc-800/80 px-1.5 py-0.5 rounded border border-zinc-750">
                            环境: {exec.environment}
                          </span>
                          {exec.duration !== undefined && (
                            <span className="bg-zinc-800/80 px-1.5 py-0.5 rounded border border-zinc-750">
                              耗时: {exec.duration}ms
                            </span>
                          )}
                        </div>
                      )}

                      {exec.notes && (
                        <p className="text-xs text-zinc-400 bg-zinc-950/40 p-2.5 rounded-lg border border-zinc-850 leading-relaxed">
                          <span className="font-semibold text-zinc-400 mr-1">执行备注:</span>
                          {exec.notes}
                        </p>
                      )}

                      {/* Inline Thumbnails (Option A) */}
                      {exec.attachments && exec.attachments.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                            验证截图
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {exec.attachments.map((att) => (
                              <div key={att.id} className="relative w-16 h-12 bg-zinc-950 border border-zinc-850 rounded overflow-hidden flex items-center justify-center">
                                <AuthImage
                                  src={att.url}
                                  alt={att.name}
                                  className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
                                  onClick={() => setPreviewUrl(att.url)}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Steps details if failed */}
                      {exec.steps && exec.steps.length > 0 && (
                        <div className="border-t border-zinc-850/60 pt-2.5 space-y-2">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                            步骤详情
                          </span>
                          <div className="space-y-1.5">
                            {exec.steps.map((s, sIdx) => (
                              <div key={sIdx} className="flex items-start justify-between gap-4 text-xs text-zinc-400 bg-zinc-950/20 p-2 rounded border border-zinc-900">
                                <span className="font-mono text-zinc-650">步骤 #{s.stepId}</span>
                                <div className="flex items-center gap-2">
                                  {s.actualResult && (
                                    <span className="text-[10px] text-zinc-400 italic">
                                      实际: {s.actualResult}
                                    </span>
                                  )}
                                  <span className={`text-[10px] font-bold ${
                                    s.status === 'PASSED' ? 'text-emerald-400' :
                                    s.status === 'FAILED' ? 'text-rose-400' : 'text-amber-400'
                                  }`}>
                                    {s.status}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Linked Bug IDs */}
                      {exec.bugIds && exec.bugIds.length > 0 && (
                        <div className="flex items-center gap-1.5 text-xs text-rose-400 bg-rose-950/10 border border-rose-900/30 p-2 rounded-lg">
                          <Bug className="w-3.5 h-3.5" />
                          <span>已关联缺陷 ID: {exec.bugIds.join(', ')}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Built-in Lightbox Popup (Option A) */}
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
                alt="截图大图预览"
                className="max-w-full max-h-full object-contain"
              />
            </div>
            <div className="text-center py-2 text-xs text-zinc-400">
              按 ESC 键或点击背景任意位置关闭
            </div>
          </div>
        </div>
      )}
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
