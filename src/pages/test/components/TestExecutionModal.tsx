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
import { TestCase, BugSeverity, TestExecutionData } from '@/types/test'
import { useExecuteTestCase, useCreateBug } from '@/hooks/useTest'
import { useProjectMembers } from '@/hooks/useProject'
import { CheckCircle, XCircle, AlertCircle, Play, Bug as BugIcon, Upload, X } from 'lucide-react'
import { uploadDocument } from '@/api/modules/document'
import { toast } from 'sonner'
import { AuthImage } from '@/components/common/AuthImage'

interface TestExecutionModalProps {
  open: boolean
  onClose: () => void
  projectId: number
  testCase?: TestCase
  testPlanId?: number
}

const SEVERITY_MAP: Record<string, BugSeverity> = {
  [BugSeverity.BLOCKER]: BugSeverity.BLOCKER,
  [BugSeverity.CRITICAL]: BugSeverity.CRITICAL,
  [BugSeverity.MAJOR]: BugSeverity.MAJOR,
  [BugSeverity.MINOR]: BugSeverity.MINOR,
  [BugSeverity.TRIVIAL]: BugSeverity.TRIVIAL,
}

const STATUS_MAP: Record<string, 'PASSED' | 'FAILED' | 'BLOCKED' | 'SKIPPED'> = {
  'PASSED': 'PASSED',
  'FAILED': 'FAILED',
  'BLOCKED': 'BLOCKED',
  'SKIPPED': 'SKIPPED'
}

export function TestExecutionModal({ open, onClose, projectId, testCase, testPlanId }: TestExecutionModalProps) {
  // Execution configuration states
  const [status, setStatus] = useState<'PASSED' | 'FAILED' | 'BLOCKED' | 'SKIPPED'>('PASSED')
  const [environment, setEnvironment] = useState('Chrome 120 / macOS')
  const [notes, setNotes] = useState('')
  
  // Steps execution status and actual results
  const [stepExecutions, setStepExecutions] = useState<{
    stepId: number
    status: 'PASSED' | 'FAILED' | 'BLOCKED'
    actualResult: string
    screenshot?: string
  }[]>([])

  // Global verification screenshots
  const [globalScreenshots, setGlobalScreenshots] = useState<string[]>([])
  
  // Image Lightbox preview url
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  
  // Upload loading state
  const [isUploading, setIsUploading] = useState(false)

  // Quick Bug Log states
  const [createBug, setCreateBug] = useState(false)
  const [bugTitle, setBugTitle] = useState('')
  const [bugSeverity, setBugSeverity] = useState<BugSeverity>(BugSeverity.MAJOR)
  const [bugAssigneeId, setBugAssigneeId] = useState<number | undefined>(undefined)

  const { data: membersPage } = useProjectMembers(projectId)
  const members = membersPage?.list ?? []

  const executeTestCaseMutation = useExecuteTestCase(projectId)
  const createBugMutation = useCreateBug(projectId)

  // Initialize states when modal opens
  useEffect(() => {
    if (open && testCase) {
      setStatus('PASSED')
      setEnvironment('Chrome 120 / macOS')
      setNotes('')
      setCreateBug(false)
      setBugTitle(`[缺陷] ${testCase.title} 执行失败`)
      setBugSeverity(BugSeverity.MAJOR)
      setBugAssigneeId(testCase.assignee?.id)
      setGlobalScreenshots([])
      setPreviewUrl(null)

      // Initialize step executions
      setStepExecutions(
        testCase.steps.map(s => ({
          stepId: s.id,
          status: 'PASSED',
          actualResult: '',
          screenshot: undefined
        }))
      )
    }
  }, [open, testCase])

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
      window.addEventListener('keydown', handleKeyDown, true) // use capture to intercept before Radix
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [previewUrl])

  const handleUploadFile = async (file: File): Promise<string> => {
    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('projectId', String(projectId))
      formData.append('title', file.name || 'test-screenshot.png')
      formData.append('description', '测试执行截图')
      
      const res = await uploadDocument(formData)
      return res.url || (res as any).fileUrl || ''
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : '未知错误'
      toast.error(`图片上传失败: ${errMsg}`)
      throw err
    } finally {
      setIsUploading(false)
    }
  }

  const handlePaste = async (
    e: React.ClipboardEvent,
    callback: (url: string) => void
  ) => {
    const items = e.clipboardData?.items
    if (!items) return
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile()
        if (file) {
          e.preventDefault()
          const toastId = toast.loading('正在上传粘贴的截图...')
          try {
            const url = await handleUploadFile(file)
            callback(url)
            toast.success('截图粘贴并上传成功', { id: toastId })
          } catch {
            toast.error('截图上传失败', { id: toastId })
          }
        }
      }
    }
  }

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    callback: (url: string) => void
  ) => {
    const file = e.target.files?.[0]
    if (file) {
      const toastId = toast.loading('正在上传文件...')
      try {
        const url = await handleUploadFile(file)
        callback(url)
        toast.success('文件上传成功', { id: toastId })
      } catch {
        toast.error('文件上传失败', { id: toastId })
      }
    }
  }

  const handleStepScreenshotChange = (index: number, url: string) => {
    setStepExecutions(prev => {
      const next = [...prev]
      next[index] = { ...next[index], screenshot: url }
      return next
    })
  }

  const handleRemoveStepScreenshot = (index: number) => {
    setStepExecutions(prev => {
      const next = [...prev]
      next[index] = { ...next[index], screenshot: undefined }
      return next
    })
  }

  const handleAddGlobalScreenshot = (url: string) => {
    setGlobalScreenshots(prev => [...prev, url])
  }

  const handleRemoveGlobalScreenshot = (index: number) => {
    setGlobalScreenshots(prev => prev.filter((_, i) => i !== index))
  }

  if (!testCase) return null

  // Automatically switch overall status to FAILED or BLOCKED if steps fail
  const handleStepStatusChange = (index: number, stepStatus: 'PASSED' | 'FAILED' | 'BLOCKED') => {
    setStepExecutions(prev => {
      const next = [...prev]
      next[index] = { ...next[index], status: stepStatus }

      // Check if any step failed or blocked, and update overall status
      const hasFailed = next.some(s => s.status === 'FAILED')
      const hasBlocked = next.some(s => s.status === 'BLOCKED')

      if (hasFailed) {
        setStatus('FAILED')
        setCreateBug(true) // Auto-check create bug on step failure
      } else if (hasBlocked) {
        setStatus('BLOCKED')
      } else {
        setStatus('PASSED')
        setCreateBug(false)
      }

      return next
    })
  }

  const handleStepActualChange = (index: number, val: string) => {
    setStepExecutions(prev => {
      const next = [...prev]
      next[index] = { ...next[index], actualResult: val }
      return next
    })
  }

  // Handle overall status dropdown change manually
  const handleOverallStatusChange = (newStatus: typeof status) => {
    setStatus(newStatus)
    if (newStatus === 'FAILED') {
      setCreateBug(true)
    } else {
      setCreateBug(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const stepScreenshots = stepExecutions.map(s => s.screenshot).filter((url): url is string => !!url)
    const allScreenshots = [...globalScreenshots, ...stepScreenshots]

    const execData: TestExecutionData = {
      testCaseId: testCase.id,
      testPlanId: testPlanId,
      status,
      environment,
      notes: notes.trim() || undefined,
      steps: stepExecutions.map(s => ({
        stepId: s.stepId,
        status: s.status,
        actualResult: s.actualResult.trim() || undefined
      })),
      attachments: allScreenshots,
      duration: Math.floor(Math.random() * 30) + 10 // Mock a duration in seconds
    }

    if (createBug && status === 'FAILED') {
      // Build Bug reproduce steps from case steps and execution results
      const bugSteps = testCase.steps.map((step, idx) => {
        const stepExec = stepExecutions[idx]
        const actualStr = stepExec.actualResult.trim() ? ` (实际输出: ${stepExec.actualResult.trim()})` : ''
        const screenshotStr = stepExec.screenshot ? ` [步骤截图](${stepExec.screenshot})` : ''
        return `步骤 ${step.stepNumber}: ${step.description} -> 预期: ${step.expectedResult}${actualStr}${screenshotStr}`
      })

      let bugDesc = `测试用例：${testCase.title}\n前置条件：${testCase.preconditions ?? '无'}\n用例描述：${testCase.description ?? '无'}\n执行环境：${environment}\n\n执行备注：${notes}`
      if (allScreenshots.length > 0) {
        bugDesc += `\n\n### 验证依据截图:\n` + allScreenshots.map((url, i) => `![验证截图 ${i+1}](${url})`).join('\n')
      }

      const bugData = {
        title: bugTitle.trim() || `[缺陷] ${testCase.title} 执行失败`,
        description: bugDesc,
        severity: bugSeverity,
        priority: testCase.priority,
        projectId,
        environment,
        stepsToReproduce: bugSteps,
        expectedBehavior: testCase.expectedResult ?? '步骤执行无误且正常通过',
        actualBehavior: notes.trim() || '测试步骤执行过程中发生异常或未达到预期输出结果',
        assigneeId: bugAssigneeId,
        tags: ['bug-from-test', ...testCase.tags],
        linkedTestCases: [testCase.id]
      }

      try {
        await createBugMutation.mutateAsync(bugData)
      } catch {
        // 创建 Bug 失败时不关闭 Modal，等待用户修正后重新提交
        return
      }
    }

    try {
      await executeTestCaseMutation.mutateAsync(execData)
      onClose()
    } catch {
      // Error handled by mutation hook
    }
  }

  const isExecuting = executeTestCaseMutation.isPending || createBugMutation.isPending || isUploading

  return (
    <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="max-w-4xl bg-zinc-950 border border-zinc-800 text-zinc-100 max-h-[90vh] overflow-y-auto shadow-2xl p-6 rounded-xl">
        <DialogHeader className="border-b border-zinc-800/60 pb-4 mb-6">
          <DialogTitle className="text-xl font-bold flex items-center gap-2 text-indigo-400">
            <Play className="w-5 h-5 text-indigo-500 fill-indigo-500" />
            执行测试用例
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Execution Settings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-zinc-900/10 border border-zinc-900 p-4 rounded-xl">
            <div>
              <Label htmlFor="overall-status" className="text-xs font-semibold text-zinc-400">最终执行结果</Label>
              <select
                id="overall-status"
                value={status}
                onChange={(e) => handleOverallStatusChange(STATUS_MAP[e.target.value] ?? 'PASSED')}
                className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 text-sm text-zinc-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none h-10"
              >
                <option value="PASSED">Passed 通过</option>
                <option value="FAILED">Failed 失败</option>
                <option value="BLOCKED">Blocked 阻塞</option>
                <option value="SKIPPED">Skipped 跳过</option>
              </select>
            </div>

            <div>
              <Label htmlFor="exec-env" className="text-xs font-semibold text-zinc-400">测试环境</Label>
              <Input
                id="exec-env"
                value={environment}
                onChange={(e) => setEnvironment(e.target.value)}
                className="mt-1.5 w-full bg-zinc-900/60 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm h-10"
              />
            </div>

            <div>
              <Label htmlFor="exec-notes" className="text-xs font-semibold text-zinc-400">执行备注说明</Label>
              <Input
                id="exec-notes"
                placeholder="例如：本次测试发现的问题..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1.5 w-full bg-zinc-900/60 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm h-10"
              />
            </div>
          </div>

          {/* Section 2: Step-by-Step Executions */}

          {/* Section 2: Step-by-Step Executions */}
          <div className="space-y-3">
            <Label className="text-base font-bold text-zinc-200">步骤执行确认</Label>
            <div className="space-y-3">
              {testCase.steps.map((step, idx) => {
                const stepExec = stepExecutions[idx] || { status: 'PASSED', actualResult: '' }
                return (
                  <div
                    key={step.id}
                    className="p-4 bg-zinc-900/20 border border-zinc-850 rounded-xl space-y-3"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-zinc-800 text-zinc-400 text-xs font-bold flex items-center justify-center">
                          {step.stepNumber}
                        </span>
                        <p className="text-sm font-bold text-zinc-200">{step.description}</p>
                      </div>

                      {/* Step Status Selector */}
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleStepStatusChange(idx, 'PASSED')}
                          className={`flex items-center gap-1.5 px-3 py-1 text-xs rounded-lg transition-all ${
                            stepExec.status === 'PASSED'
                              ? 'bg-emerald-950/40 border border-emerald-900/60 text-emerald-300'
                              : 'text-zinc-500 hover:text-zinc-300'
                          }`}
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          通过
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleStepStatusChange(idx, 'FAILED')}
                          className={`flex items-center gap-1.5 px-3 py-1 text-xs rounded-lg transition-all ${
                            stepExec.status === 'FAILED'
                              ? 'bg-rose-950/40 border border-rose-900/60 text-rose-300 font-bold'
                              : 'text-zinc-500 hover:text-zinc-300'
                          }`}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          失败
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleStepStatusChange(idx, 'BLOCKED')}
                          className={`flex items-center gap-1.5 px-3 py-1 text-xs rounded-lg transition-all ${
                            stepExec.status === 'BLOCKED'
                              ? 'bg-amber-950/40 border border-amber-900/60 text-amber-300'
                              : 'text-zinc-500 hover:text-zinc-300'
                          }`}
                        >
                          <AlertCircle className="w-3.5 h-3.5" />
                          阻塞
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                      <div className="bg-zinc-900/40 p-2.5 border border-zinc-850 rounded-lg">
                        <span className="text-[10px] font-semibold text-zinc-500 uppercase block mb-1">预期结果</span>
                        <p className="text-xs text-zinc-400">{step.expectedResult}</p>
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold text-zinc-500 uppercase block mb-1">实际输出</span>
                        <input
                          type="text"
                          placeholder="请输入该步骤的实际结果（可不填）"
                          value={stepExec.actualResult}
                          onChange={(e) => handleStepActualChange(idx, e.target.value)}
                          className="w-full bg-zinc-900/40 border border-zinc-850 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-xs px-2.5 text-zinc-200 outline-none h-10"
                        />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Section 2.5: Unified Global Validation Screenshots Paste Box */}
          <div className="space-y-2.5 border-t border-zinc-800/60 pt-6">
            <Label className="text-sm font-semibold text-zinc-300">全局验证截图依据</Label>
            
            {/* Show uploaded screenshots */}
            {globalScreenshots.length > 0 && (
              <div className="flex flex-wrap gap-3 items-center">
                {globalScreenshots.map((url, gIdx) => (
                  <div key={url} className="relative group w-32 h-20 bg-zinc-950 border border-zinc-850 rounded-lg overflow-hidden flex items-center justify-center shadow-md">
                    <AuthImage
                      src={url}
                      alt="验证截图"
                      className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={() => setPreviewUrl(url)}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveGlobalScreenshot(gIdx)}
                      className="absolute top-1 right-1 p-1 rounded-full bg-zinc-950/80 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Paste Target Area */}
            <div
              tabIndex={0}
              onPaste={(e) => handlePaste(e, handleAddGlobalScreenshot)}
              className="w-full min-h-[120px] bg-zinc-900/40 border border-dashed border-zinc-800 hover:border-zinc-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg flex flex-col items-center justify-center cursor-pointer p-4 outline-none transition-all"
            >
              <div className="text-center space-y-1 text-zinc-500">
                <p className="text-sm font-semibold">点击此区域后直接 Ctrl+V / Cmd+V 粘贴截图</p>
                <p className="text-xs text-zinc-600">图片将自动上传并在上方缩略图展示，支持多张粘贴</p>
              </div>
            </div>
          </div>

          {/* Section 3: Quick Bug Logging Panel */}
          {status === 'FAILED' && (
            <div className="p-5 bg-rose-950/5 border border-rose-900/20 shadow-lg shadow-rose-950/5 rounded-xl space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex items-center justify-between pb-2 border-b border-rose-900/10">
                <div className="flex items-center gap-2 text-rose-400 font-bold">
                  <BugIcon className="w-5 h-5 text-rose-500" />
                  <h4>快速记录并提交缺陷 (Log Bug)</h4>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="create-bug-check"
                    checked={createBug}
                    onChange={(e) => setCreateBug(e.target.checked)}
                    className="w-4.5 h-4.5 accent-rose-600 rounded bg-zinc-900 border-zinc-800 text-rose-600 focus:ring-0 focus:ring-offset-0"
                  />
                  <Label htmlFor="create-bug-check" className="text-xs text-zinc-300 font-semibold cursor-pointer">
                    一键创建并关联此缺陷
                  </Label>
                </div>
              </div>

              {createBug && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-6">
                    <Label htmlFor="bug-title" className="text-xs font-semibold text-zinc-400">缺陷标题</Label>
                    <Input
                      id="bug-title"
                      value={bugTitle}
                      onChange={(e) => setBugTitle(e.target.value)}
                      className="mt-1 w-full bg-zinc-950 border-zinc-855 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 rounded-lg text-xs h-10"
                      required
                    />
                  </div>

                  <div className="md:col-span-3">
                    <Label htmlFor="bug-severity" className="text-xs font-semibold text-zinc-400">严重程度</Label>
                    <select
                      id="bug-severity"
                      value={bugSeverity}
                      onChange={(e) => {
                        const val = SEVERITY_MAP[e.target.value]
                        if (val) setBugSeverity(val)
                      }}
                      className="mt-1 w-full rounded-lg border border-zinc-850 bg-zinc-950 px-3 text-xs text-zinc-100 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-none h-10"
                    >
                      <option value={BugSeverity.BLOCKER}>Blocker 崩溃阻碍</option>
                      <option value={BugSeverity.CRITICAL}>Critical 严重缺陷</option>
                      <option value={BugSeverity.MAJOR}>Major 主要功能缺陷</option>
                      <option value={BugSeverity.MINOR}>Minor 次要界面缺陷</option>
                      <option value={BugSeverity.TRIVIAL}>Trivial 建议优化</option>
                    </select>
                  </div>

                  <div className="md:col-span-3">
                    <Label htmlFor="bug-assignee" className="text-xs font-semibold text-zinc-400">指派负责人</Label>
                    <select
                      id="bug-assignee"
                      value={bugAssigneeId || ''}
                      onChange={(e) => setBugAssigneeId(e.target.value ? Number(e.target.value) : undefined)}
                      className="mt-1 w-full rounded-lg border border-zinc-850 bg-zinc-950 px-3 text-xs text-zinc-100 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-none h-10"
                    >
                      <option value="">待指派</option>
                      {members.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="border-t border-zinc-800/60 pt-4 mt-6 flex justify-end gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className="text-zinc-400 hover:text-zinc-200 border border-transparent hover:bg-zinc-900 rounded-lg"
            >
              取消
            </Button>
            <Button
              type="submit"
              disabled={isExecuting}
              className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 px-6 rounded-lg transition-all active:scale-95 duration-150"
            >
              {isExecuting ? '提交中...' : '提交执行结果'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
      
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
            <div className="text-center py-2 text-xs text-zinc-500">
              按 ESC 键或点击背景任意位置关闭
            </div>
          </div>
        </div>
      )}
    </Dialog>
  )
}
