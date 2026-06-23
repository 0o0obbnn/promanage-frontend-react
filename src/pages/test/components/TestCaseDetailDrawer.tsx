import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  TestCase,
  TestCasePriority,
  TestCaseStatus,
  TestCaseType
} from '@/types/test'
import { useTestCaseExecutions, useBugs } from '@/hooks/useTest'
import {
  Calendar,
  User,
  Tag,
  ListTodo,
  History,
  AlertCircle,
  Clock,
  CheckCircle,
  XCircle,
  FileText,
  Workflow,
  X,
  Bug
} from 'lucide-react'
import { AuthImage } from '@/components/common/AuthImage'

interface TestCaseDetailDrawerProps {
  open: boolean
  onClose: () => void
  projectId: number
  testCase?: TestCase
}

type TabType = 'details' | 'history' | 'bugs'

export function TestCaseDetailDrawer({ open, onClose, projectId, testCase }: TestCaseDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<TabType>('details')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  // Keydown ESC to close Lightbox
  useEffect(() => {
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

  // Fetch execution history & linked bugs
  const { data: executions = [], isLoading: isLoadingExecutions } = useTestCaseExecutions(testCase?.id ?? 0, open && !!testCase)
  const { data: bugsPage } = useBugs({ projectId, page: 1, pageSize: 100 })
  const linkedBugs = (bugsPage?.list ?? []).filter(bug =>
    testCase ? bug.linkedTestCases?.includes(testCase.id) : false
  )

  if (!testCase) return null

  // Helpers for badge styles
  const getPriorityBadge = (p: TestCasePriority) => {
    switch (p) {
      case TestCasePriority.LOW:
        return 'bg-zinc-800 border-zinc-700 text-zinc-400'
      case TestCasePriority.MEDIUM:
        return 'bg-blue-950/40 border-blue-900/60 text-blue-300'
      case TestCasePriority.HIGH:
        return 'bg-orange-950/40 border-orange-900/60 text-orange-300'
      case TestCasePriority.URGENT:
        return 'bg-red-950/40 border-red-900/60 text-red-300 animate-pulse'
    }
  }

  const getStatusBadge = (s: TestCaseStatus) => {
    switch (s) {
      case TestCaseStatus.DRAFT:
        return 'bg-zinc-800/80 border-zinc-700 text-zinc-400'
      case TestCaseStatus.READY:
        return 'bg-blue-950/40 border-blue-900/60 text-blue-300'
      case TestCaseStatus.IN_PROGRESS:
        return 'bg-indigo-950/40 border-indigo-900/60 text-indigo-300'
      case TestCaseStatus.PASSED:
        return 'bg-emerald-950/40 border-emerald-900/60 text-emerald-300'
      case TestCaseStatus.FAILED:
        return 'bg-rose-950/40 border-rose-900/60 text-rose-300'
      case TestCaseStatus.BLOCKED:
        return 'bg-amber-950/40 border-amber-900/60 text-amber-300'
      case TestCaseStatus.SKIPPED:
        return 'bg-purple-950/40 border-purple-900/60 text-purple-300'
    }
  }

  const getExecutionStatusIcon = (status: string) => {
    switch (status) {
      case 'PASSED':
        return <CheckCircle className="w-4 h-4 text-emerald-400" />
      case 'FAILED':
        return <XCircle className="w-4 h-4 text-rose-400" />
      case 'BLOCKED':
        return <AlertCircle className="w-4 h-4 text-amber-400" />
      default:
        return <Clock className="w-4 h-4 text-zinc-400" />
    }
  }

  const getTestCaseTypeName = (type: TestCaseType) => {
    const mapping: Record<TestCaseType, string> = {
      [TestCaseType.FUNCTIONAL]: '功能测试',
      [TestCaseType.UI]: 'UI 界面测试',
      [TestCaseType.PERFORMANCE]: '性能测试',
      [TestCaseType.SECURITY]: '安全测试',
      [TestCaseType.INTEGRATION]: '接口集成测试',
      [TestCaseType.REGRESSION]: '回归测试',
      [TestCaseType.ACCEPTANCE]: '验收测试',
      [TestCaseType.UNIT]: '单元测试',
    }
    return mapping[type] ?? type
  }

  return (
    <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
      {/* Slide-over Content Container */}
      <DialogContent className="fixed inset-y-0 right-0 h-full w-full max-w-2xl bg-zinc-950 border-l border-zinc-850 shadow-2xl z-50 flex flex-col p-0 rounded-none gap-0 focus:outline-none">
        
        {/* Drawer Header */}
        <div className="p-6 border-b border-zinc-800/60">
          <div className="flex items-center gap-2 mb-3">
            <span className={`inline-flex items-center border text-xs px-2.5 py-0.5 rounded-full font-medium ${getStatusBadge(testCase.status)}`}>
              {testCase.status}
            </span>
            <span className={`inline-flex items-center border text-xs px-2.5 py-0.5 rounded-full font-medium ${getPriorityBadge(testCase.priority)}`}>
              {testCase.priority}
            </span>
            <span className="bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs px-2.5 py-0.5 rounded-full">
              {getTestCaseTypeName(testCase.type)}
            </span>
          </div>
          <DialogTitle className="text-xl font-bold text-zinc-100 pr-8 leading-snug">
            {testCase.title}
          </DialogTitle>
        </div>

        {/* Drawer Navigation Tabs */}
        <div className="flex border-b border-zinc-800/60 px-6 bg-zinc-900/10">
          {(['details', 'history', 'bugs'] as const).map((tab) => {
            const labelMap = {
              details: { text: '详细配置', icon: <FileText className="w-4 h-4" /> },
              history: { text: `执行记录 (${executions.length})`, icon: <History className="w-4 h-4" /> },
              bugs: { text: `关联缺陷 (${linkedBugs.length})`, icon: <AlertCircle className="w-4 h-4" /> }
            }
            const active = activeTab === tab
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex items-center gap-1.5 py-3.5 px-4 text-sm font-medium border-b-2 transition-all duration-200 outline-none -mb-[1px] ${
                  active
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {labelMap[tab].icon}
                {labelMap[tab].text}
              </button>
            )
          })}
        </div>

        {/* Drawer Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'details' && (
            <div className="space-y-6">
              {/* Description */}
              {testCase.description && (
                <div className="space-y-1.5">
                  <h4 className="text-sm font-semibold text-zinc-400 flex items-center gap-1.5">
                    <Workflow className="w-4 h-4 text-indigo-400" />
                    用例描述
                  </h4>
                  <p className="text-sm text-zinc-300 bg-zinc-900/30 border border-zinc-850 p-4 rounded-xl leading-relaxed whitespace-pre-wrap">
                    {testCase.description}
                  </p>
                </div>
              )}

              {/* Preconditions */}
              {testCase.preconditions && (
                <div className="space-y-1.5">
                  <h4 className="text-sm font-semibold text-zinc-400">前置条件</h4>
                  <p className="text-sm text-zinc-300 bg-zinc-900/30 border border-zinc-850 p-4 rounded-xl leading-relaxed whitespace-pre-wrap">
                    {testCase.preconditions}
                  </p>
                </div>
              )}

              {/* Steps List */}
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-zinc-400 flex items-center gap-1.5">
                  <ListTodo className="w-4 h-4 text-indigo-400" />
                  结构化测试步骤
                </h4>
                <div className="space-y-3">
                  {testCase.steps.map((step) => (
                    <div
                      key={step.stepNumber}
                      className="p-4 bg-zinc-900/20 border border-zinc-850 rounded-xl space-y-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-zinc-800 text-zinc-400 text-xs font-semibold flex items-center justify-center">
                          {step.stepNumber}
                        </span>
                        <span className="text-xs text-zinc-500">测试步骤</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                        <div>
                          <span className="text-xs font-medium text-zinc-500 block mb-1">步骤动作</span>
                          <p className="text-sm text-zinc-300 whitespace-pre-wrap">{step.description}</p>
                        </div>
                        <div>
                          <span className="text-xs font-medium text-zinc-500 block mb-1">预期结果</span>
                          <p className="text-sm text-zinc-300 whitespace-pre-wrap">{step.expectedResult}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Metadata Attributes */}
              <div className="border-t border-zinc-800/60 pt-6 grid grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <User className="w-4.5 h-4.5 text-zinc-500" />
                    <span className="text-zinc-500">创建人:</span>
                    <span className="text-zinc-300">{testCase.author.name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <User className="w-4.5 h-4.5 text-zinc-500" />
                    <span className="text-zinc-500">指派执行人:</span>
                    <span className="text-zinc-300">{testCase.assignee?.name ?? '未指派'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="w-4.5 h-4.5 text-zinc-500" />
                    <span className="text-zinc-500">创建时间:</span>
                    <span className="text-zinc-300">
                      {testCase.createdAt ? new Date(testCase.createdAt).toLocaleString() : ''}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  {testCase.testData && (
                    <div className="space-y-1">
                      <span className="text-xs font-medium text-zinc-500 block">测试数据:</span>
                      <p className="text-xs text-zinc-400 bg-zinc-900/40 p-2 border border-zinc-850 rounded font-mono break-all whitespace-pre-wrap">
                        {testCase.testData}
                      </p>
                    </div>
                  )}

                  {testCase.tags && testCase.tags.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-zinc-500 block">分类标签:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {testCase.tags.map(t => (
                          <span
                            key={t}
                            className="inline-flex items-center gap-1 bg-zinc-900 border border-zinc-800 text-zinc-400 text-[10px] px-2 py-0.5 rounded"
                          >
                            <Tag className="w-2.5 h-2.5" />
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-4">
              {isLoadingExecutions ? (
                <p className="text-center text-sm text-zinc-500 py-8">正在载入执行记录...</p>
              ) : executions.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-zinc-800 rounded-xl">
                  <Clock className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                  <p className="text-sm text-zinc-500">暂无执行历史记录</p>
                </div>
              ) : (
                <div className="relative border-l border-zinc-800 ml-3 pl-6 space-y-6 py-2">
                  {executions.map((exec) => (
                    <div key={exec.id} className="relative space-y-2">
                      {/* Timeline Dot */}
                      <span className="absolute -left-[31px] top-1.5 bg-zinc-950 p-0.5 rounded-full z-10">
                        {getExecutionStatusIcon(exec.status)}
                      </span>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-zinc-400 flex items-center gap-1">
                          <User className="w-3.5 h-3.5" />
                          {exec.executor.name}
                        </span>
                        <span className="text-xs text-zinc-500">
                          {exec.executedAt ? new Date(exec.executedAt).toLocaleString() : ''}
                        </span>
                      </div>

                      <div className="p-3 bg-zinc-900/30 border border-zinc-850 rounded-lg space-y-2 text-xs">
                        {exec.environment && (
                          <div className="text-zinc-500">
                            测试环境: <span className="text-zinc-300 font-mono">{exec.environment}</span>
                          </div>
                        )}
                        {exec.notes && (
                          <div className="text-zinc-400">
                            执行说明: <span className="text-zinc-300">{exec.notes}</span>
                          </div>
                        )}
                        {exec.duration !== undefined && (
                          <div className="text-zinc-500">
                            耗时: <span className="text-zinc-300">{exec.duration} 秒</span>
                          </div>
                        )}
                        {exec.attachments && exec.attachments.length > 0 && (
                          <div className="space-y-1.5 pt-1">
                            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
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
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'bugs' && (
            <div className="space-y-4">
              {linkedBugs.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-zinc-800 rounded-xl">
                  <CheckCircle className="w-8 h-8 text-emerald-600/60 mx-auto mb-2" />
                  <p className="text-sm text-zinc-500">太棒了，此用例目前未关联任何缺陷！</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {linkedBugs.map((bug) => (
                    <a
                      key={bug.id}
                      href={`/test/bugs/${bug.id}`}
                      className="block p-4 bg-zinc-900/20 border border-zinc-850 hover:border-indigo-900/60 rounded-xl transition-all duration-200 group"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-indigo-400 group-hover:text-indigo-300 font-mono">
                          #BUG-{bug.id}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-400">
                          {bug.status}
                        </span>
                      </div>
                      <h5 className="text-sm font-bold text-zinc-200 group-hover:text-white transition-colors">
                        {bug.title}
                      </h5>
                      <div className="flex items-center gap-3 mt-3 text-xs text-zinc-500">
                        <span>严重程度: <strong className="text-zinc-400">{bug.severity}</strong></span>
                        <span>优先级: <strong className="text-zinc-400">{bug.priority}</strong></span>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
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
            <div className="text-center py-2 text-xs text-zinc-500">
              按 ESC 键或点击背景任意位置关闭
            </div>
          </div>
        </div>
      )}
    </Dialog>
  )
}
