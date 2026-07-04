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
import { TestPlan } from '@/types/test'
import { useCreateTestPlan, useUpdateTestPlan, useTestCases } from '@/hooks/useTest'
import { useProjectMembers } from '@/hooks/useProject'
import { Search, Sparkles, AlertCircle } from 'lucide-react'

interface TestPlanFormModalProps {
  open: boolean
  onClose: () => void
  projectId: number
  testPlan?: TestPlan
}

export function TestPlanFormModal({ open, onClose, projectId, testPlan }: TestPlanFormModalProps) {
  const isEdit = !!testPlan

  // Form states
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [ownerId, setOwnerId] = useState<number | undefined>(undefined)
  const [memberIds, setMemberIds] = useState<number[]>([])
  const [selectedCaseIds, setSelectedCaseIds] = useState<number[]>([])
  
  // Search query for case selection
  const [caseKeyword, setCaseKeyword] = useState('')

  // Queries & Mutations
  const { data: membersPage } = useProjectMembers(projectId)
  const members = membersPage?.list ?? []

  const { data: testCasesPage } = useTestCases({
    projectId,
    page: 1,
    pageSize: 1000, // Fetch plenty of test cases to let user pick
    keyword: caseKeyword.trim() || undefined
  })
  const availableTestCases = testCasesPage?.list ?? []

  const createTestPlanMutation = useCreateTestPlan(projectId)
  const updateTestPlanMutation = useUpdateTestPlan(testPlan?.id ?? 0, projectId)

  // Initialize form
  useEffect(() => {
    if (open) {
      if (testPlan) {
        setName(testPlan.name)
        setDescription(testPlan.description)
        setStartDate(testPlan.startDate ? testPlan.startDate.substring(0, 10) : '')
        setEndDate(testPlan.endDate ? testPlan.endDate.substring(0, 10) : '')
        setOwnerId(testPlan.owner?.id)
        setMemberIds(testPlan.members?.map(m => m.id) ?? [])
        setSelectedCaseIds(testPlan.testCaseIds ?? [])
      } else {
        setName('')
        setDescription('')
        // Set default dates to today -> next week
        const today = new Date()
        const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
        setStartDate(today.toISOString().substring(0, 10))
        setEndDate(nextWeek.toISOString().substring(0, 10))
        setOwnerId(undefined)
        setMemberIds([])
        setSelectedCaseIds([])
      }
      setCaseKeyword('')
    }
  }, [open, testPlan])

  // Handle case selection check
  const handleToggleCase = (caseId: number) => {
    setSelectedCaseIds(prev =>
      prev.includes(caseId) ? prev.filter(id => id !== caseId) : [...prev, caseId]
    )
  }

  const handleSelectAllCases = () => {
    const allAvailableIds = availableTestCases.map(c => c.id)
    const allSelected = allAvailableIds.every(id => selectedCaseIds.includes(id))

    if (allSelected) {
      // Uncheck all shown
      setSelectedCaseIds(prev => prev.filter(id => !allAvailableIds.includes(id)))
    } else {
      // Check all shown
      setSelectedCaseIds(prev => {
        const union = new Set([...prev, ...allAvailableIds])
        return Array.from(union)
      })
    }
  }

  // Handle member selection check
  const handleToggleMember = (memberId: number) => {
    setMemberIds(prev =>
      prev.includes(memberId) ? prev.filter(id => id !== memberId) : [...prev, memberId]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !startDate || !endDate) return

    const data: {
      name: string
      description: string
      projectId: number
      startDate: string
      endDate: string
      testCaseIds: number[]
      memberIds: number[]
      ownerId?: number
    } = {
      name: name.trim(),
      description: description.trim(),
      projectId,
      startDate,
      endDate,
      testCaseIds: selectedCaseIds,
      memberIds
    }

    if (ownerId) {
      data.ownerId = ownerId
    }

    try {
      if (isEdit) {
        await updateTestPlanMutation.mutateAsync({
          ...data,
          status: testPlan?.status ?? 'planning'
        })
      } else {
        await createTestPlanMutation.mutateAsync(data)
      }
      onClose()
    } catch {
      // Handled by mutation hook
    }
  }

  const isSaving = createTestPlanMutation.isPending || updateTestPlanMutation.isPending

  return (
    <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="max-w-5xl bg-zinc-950 border border-zinc-800 text-zinc-100 max-h-[90vh] overflow-y-auto shadow-2xl p-6 rounded-xl">
        <DialogHeader className="border-b border-zinc-800/60 pb-4 mb-6">
          <DialogTitle className="text-xl font-bold flex items-center gap-2 text-indigo-400">
            <Sparkles className="w-5 h-5" />
            {isEdit ? '编辑测试计划' : '新建测试计划'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Column: Basic configuration */}
            <div className="lg:col-span-5 space-y-4">
              <div>
                <Label htmlFor="name" className="text-sm font-semibold text-zinc-300">计划名称 <span className="text-red-500">*</span></Label>
                <Input
                  id="name"
                  placeholder="如：Sprint 10 迭代测试计划"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full bg-zinc-900/40 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm h-10"
                  required
                />
              </div>

              <div>
                <Label htmlFor="desc" className="text-sm font-semibold text-zinc-300">计划描述</Label>
                <textarea
                  id="desc"
                  placeholder="请简要说明本次测试计划的测试范围、目的或重点关注区域"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1.5 w-full h-24 bg-zinc-900/40 border border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm p-3 resize-none focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="startDate" className="text-sm font-semibold text-zinc-300">开始日期 <span className="text-red-500">*</span></Label>
                  <div className="relative mt-1.5">
                    <Input
                      id="startDate"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full bg-zinc-900/40 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm block h-10"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="endDate" className="text-sm font-semibold text-zinc-300">结束日期 <span className="text-red-500">*</span></Label>
                  <div className="relative mt-1.5">
                    <Input
                      id="endDate"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full bg-zinc-900/40 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm block h-10"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="owner" className="text-sm font-semibold text-zinc-300">计划负责人</Label>
                <select
                  id="owner"
                  value={ownerId || ''}
                  onChange={(e) => setOwnerId(e.target.value ? Number(e.target.value) : undefined)}
                  className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 text-sm text-zinc-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none h-10"
                >
                  <option value="">请选择负责人</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Members Checklist */}
              <div>
                <Label className="text-sm font-semibold text-zinc-300 block mb-1.5">参与成员</Label>
                <div className="border border-zinc-800 bg-zinc-900/20 rounded-lg max-h-36 overflow-y-auto p-3 space-y-2">
                  {members.map((member) => {
                    const isChecked = memberIds.includes(member.id)
                    return (
                      <label key={member.id} className="flex items-center gap-2 cursor-pointer text-sm text-zinc-300 hover:text-white select-none">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleMember(member.id)}
                          className="w-4 h-4 accent-indigo-600 rounded bg-zinc-950 border-zinc-800 text-indigo-600 focus:ring-0"
                        />
                        <span>{member.name}</span>
                      </label>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Case Selection */}
            <div className="lg:col-span-7 flex flex-col h-full border-l lg:border-zinc-800/60 lg:pl-8">
              <div className="flex items-center justify-between mb-3.5">
                <Label className="text-sm font-bold text-zinc-200">
                  关联测试用例 ({selectedCaseIds.length} 已选)
                </Label>
                {availableTestCases.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSelectAllCases}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
                  >
                    {availableTestCases.every(c => selectedCaseIds.includes(c.id)) ? '取消全选' : '全选当前'}
                  </button>
                )}
              </div>

              {/* Case Search Input */}
              <div className="relative mb-3">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                <Input
                  placeholder="搜索项目中的测试用例标题..."
                  value={caseKeyword}
                  onChange={(e) => setCaseKeyword(e.target.value)}
                  className="w-full bg-zinc-900/40 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-xs pl-9 h-10"
                />
              </div>

              {/* Case Picker Box */}
              <div className="flex-1 border border-zinc-800 bg-zinc-900/10 rounded-lg max-h-80 overflow-y-auto p-3 space-y-2.5">
                {availableTestCases.length === 0 ? (
                  <div className="text-center py-12 text-zinc-400 text-xs">
                    <AlertCircle className="w-6 h-6 mx-auto mb-2 text-zinc-400" />
                    没有找到符合条件的测试用例
                  </div>
                ) : (
                  availableTestCases.map((c) => {
                    const isChecked = selectedCaseIds.includes(c.id)
                    return (
                      <div
                        key={c.id}
                        onClick={() => handleToggleCase(c.id)}
                        className={`flex items-start gap-3 p-2.5 border rounded-lg cursor-pointer transition-all duration-150 ${
                          isChecked
                            ? 'bg-indigo-950/20 border-indigo-900/60'
                            : 'bg-zinc-950/40 border-zinc-850 hover:border-zinc-800'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          readOnly
                          className="w-4 h-4 mt-0.5 accent-indigo-600 rounded text-indigo-600 focus:ring-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-zinc-200 truncate">{c.title}</p>
                          <div className="flex items-center gap-2 mt-1 text-[10px] text-zinc-400">
                            <span>#{c.id}</span>
                            <span>优先级: {c.priority}</span>
                            <span>类型: {c.type}</span>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

          </div>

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
              disabled={isSaving}
              className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 px-6 rounded-lg transition-all active:scale-95 duration-150"
            >
              {isSaving ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
