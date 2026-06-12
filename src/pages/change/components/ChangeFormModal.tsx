import React, { useState, useEffect } from 'react'
import { toast } from 'sonner'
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
      newErrors.projectId = '请选择项目'
    }
    if (!title.trim()) {
      newErrors.title = '请输入变更标题'
    } else if (title.length < 2 || title.length > 100) {
      newErrors.title = '变更标题长度在 2-100 个字符之间'
    }
    if (!description.trim()) {
      newErrors.description = '请输入变更描述'
    }
    if (!impactAnalysis.trim()) {
      newErrors.impactAnalysis = '请输入影响分析内容'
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
      toast.error(err instanceof Error ? err.message : '创建变更失败')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-zinc-950 border border-zinc-800 text-zinc-100 max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-zinc-100">申请变更请求</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Project Selection */}
          <div className="space-y-1.5">
            <Label htmlFor="change-project-id" className="text-zinc-300">关联项目</Label>
            <select
              id="change-project-id"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(Number(e.target.value))}
              disabled={!!projectId}
              className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              <option value={0} disabled>请选择项目</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            {errors.projectId && <p className="text-xs text-pink-500 font-mono">{errors.projectId}</p>}
          </div>

          {/* Change Title */}
          <div className="space-y-1.5">
            <Label htmlFor="change-title" className="text-zinc-300">变更标题</Label>
            <Input
              id="change-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="如: 重构用户认证流程"
              className="bg-zinc-900 border-zinc-850 focus-visible:ring-indigo-500"
              maxLength={100}
            />
            {errors.title && <p className="text-xs text-pink-500 font-mono">{errors.title}</p>}
          </div>

          {/* Type & Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="change-type" className="text-zinc-300">变更类型</Label>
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
                <option value="FEATURE">新特性</option>
                <option value="BUGFIX">缺陷修复</option>
                <option value="OPTIMIZATION">性能优化</option>
                <option value="REFACTOR">代码重构</option>
                <option value="CONFIG">配置变更</option>
                <option value="OTHER">其他</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="change-priority" className="text-zinc-300">优先级</Label>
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
                <option value="LOW">低</option>
                <option value="MEDIUM">中</option>
                <option value="HIGH">高</option>
                <option value="CRITICAL">紧急</option>
              </select>
            </div>
          </div>

          {/* Change Reason */}
          <div className="space-y-1.5">
            <Label htmlFor="change-reason" className="text-zinc-300">变更原因</Label>
            <Input
              id="change-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="请输入发起变更的业务或技术原因（可选）"
              className="bg-zinc-900 border-zinc-850 focus-visible:ring-indigo-500"
            />
          </div>

          {/* Change Description */}
          <div className="space-y-1.5">
            <Label htmlFor="change-desc" className="text-zinc-300">变更描述</Label>
            <textarea
              id="change-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="详细说明本次变更包含的修改内容..."
              rows={3}
              className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none font-sans"
            />
            {errors.description && <p className="text-xs text-pink-500 font-mono">{errors.description}</p>}
          </div>

          {/* Impact Analysis */}
          <div className="space-y-1.5">
            <Label htmlFor="change-impact-analysis" className="text-zinc-300">影响分析</Label>
            <textarea
              id="change-impact-analysis"
              value={impactAnalysis}
              onChange={(e) => setImpactAnalysis(e.target.value)}
              placeholder="分析本次变更可能对现有系统或业务造成的影响..."
              rows={3}
              className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none font-sans"
            />
            {errors.impactAnalysis && <p className="text-xs text-pink-500 font-mono">{errors.impactAnalysis}</p>}
          </div>

          {/* Rollback Plan */}
          <div className="space-y-1.5">
            <Label htmlFor="change-rollback-plan" className="text-zinc-300">回滚方案（选填）</Label>
            <textarea
              id="change-rollback-plan"
              value={rollbackPlan}
              onChange={(e) => setRollbackPlan(e.target.value)}
              placeholder="当变更部署失败或出现严重线上故障时的回退机制..."
              rows={2}
              className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none font-sans"
            />
          </div>

          {/* Test Strategy */}
          <div className="space-y-1.5">
            <Label htmlFor="change-test-strategy" className="text-zinc-300">测试策略（选填）</Label>
            <textarea
              id="change-test-strategy"
              value={testStrategy}
              onChange={(e) => setTestStrategy(e.target.value)}
              placeholder="测试用例、回归路径或人工验收流程..."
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
              取消
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="bg-indigo-650 hover:bg-indigo-700 text-white transition-colors"
            >
              {createMutation.isPending ? '提交中...' : '提交申请'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
