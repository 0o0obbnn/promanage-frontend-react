import React, { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

interface ConfirmState {
  open: boolean
  message: string
  action: () => void
  variant?: 'danger' | 'default'
}
import {
  ArrowLeft,
  Folder,
  Lock,
  Layers,
  FileText,
  Settings,
  Compass,
  Plus
} from 'lucide-react'
import { useAuthStore } from '@/stores/useAuthStore'
import { useEffectiveRole } from '@/hooks/useEffectiveRole'
import {
  useProject,
  useProjectMembers,
  useProjectStatistics,
  useUpdateProject,
  useDeleteProject,
  useArchiveProject,
  useRestoreProject,
  useAddProjectMember,
  useUpdateProjectMemberRole,
  useRemoveProjectMember
} from '@/hooks/useProject'
import {
  useTasks,
  useUpdateTaskStatusMutationGeneral,
  useDeleteTaskMutation,
  useCreateTaskMutation
} from '@/hooks/useTask'
import { TaskFilterBar } from './components/TaskFilterBar'
import { TaskListView } from './components/TaskListView'
import { TaskKanbanView } from './components/TaskKanbanView'
import { TaskDetailDrawer } from './components/TaskDetailDrawer'
import { TaskStatus, TaskPriority } from '@/types/task'
import { getStatusText } from '@/pages/project/components/utils'
import { ProjectStatus } from '@/types/project'

const TASK_STATUS_VALUES: readonly TaskStatus[] = Object.values(TaskStatus)
const TASK_PRIORITY_VALUES: readonly TaskPriority[] = Object.values(TaskPriority)
function isStatus(v: string): v is TaskStatus {
  return TASK_STATUS_VALUES.some((s) => s === v)
}
function isPriority(v: string): v is TaskPriority {
  return TASK_PRIORITY_VALUES.some((p) => p === v)
}
function toStatus(v: string): TaskStatus | undefined {
  return isStatus(v) ? v : undefined
}
function toPriority(v: string): TaskPriority | undefined {
  return isPriority(v) ? v : undefined
}
import { Button } from '@/components/ui/button'
import { ProjectInfoCard } from './components/ProjectInfoCard'
import { ProjectStatisticsCard } from './components/ProjectStatisticsCard'
import { ProjectActivityTimeline } from './components/ProjectActivityTimeline'
import { ProjectMemberList } from './components/ProjectMemberList'
import { ProjectFormModal } from './components/ProjectFormModal'
import { ProjectSettingsPanel } from './components/ProjectSettingsPanel'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'

export const ProjectDetail = () => {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const projectId = Number(id)
  const navigate = useNavigate()
  const effectiveRole = useEffectiveRole()
  const { userInfo } = useAuthStore()

  // Tabs state: overview, kanban, tasks, documents, settings
  const [activeTab, setActiveTab] = useState<'overview' | 'kanban' | 'tasks' | 'documents' | 'settings'>('overview')
 const [confirmState, setConfirmState] = useState<ConfirmState>({ open: false, message: '', action: () => {} })
  const [formOpen, setFormOpen] = useState(false)

  // Task specific states
  const [taskKeyword, setTaskKeyword] = useState('')
  const [taskStatus, setTaskStatus] = useState('ALL')
  const [taskPriority, setTaskPriority] = useState('ALL')
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null)
  const [createTaskOpen, setCreateTaskOpen] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskDescription, setNewTaskDescription] = useState('')
  const [newTaskStatus, setNewTaskStatus] = useState<TaskStatus>(TaskStatus.TODO)
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>(TaskPriority.MEDIUM)
  const [newTaskAssigneeId, setNewTaskAssigneeId] = useState<number | undefined>(undefined)
  const [newTaskStartDate, setNewTaskStartDate] = useState('')
  const [newTaskDueDate, setNewTaskDueDate] = useState('')
  const [newTaskEstimatedHours, setNewTaskEstimatedHours] = useState('')

  // API Queries
  const { data: project, isLoading: isProjectLoading, error: projectError } = useProject(projectId)
  const { data: membersPage, isLoading: isMembersLoading } = useProjectMembers(projectId)
  const { data: statistics, isLoading: isStatsLoading } = useProjectStatistics(projectId)

  const { data: tasksData, isLoading: isTasksLoading } = useTasks(projectId, {
    keyword: taskKeyword || undefined,
    status: toStatus(taskStatus),
    priority: toPriority(taskPriority)
  })
  const projectTasks = tasksData?.list || []
  const selectedTask = projectTasks.find(t => t.id === activeTaskId)

  // Mutations
  const updateMutation = useUpdateProject(projectId)
  const deleteMutation = useDeleteProject()
  const archiveMutation = useArchiveProject()
  const restoreMutation = useRestoreProject()
  const addMemberMutation = useAddProjectMember(projectId)
  const updateMemberRoleMutation = useUpdateProjectMemberRole(projectId)
  const removeMemberMutation = useRemoveProjectMember(projectId)

  const createTaskMutation = useCreateTaskMutation()
  const updateStatusMutation = useUpdateTaskStatusMutationGeneral()
  const deleteTaskMutation = useDeleteTaskMutation()

  const handleUpdateTaskStatus = async (id: number, statusVal: TaskStatus) => {
    try {
      await updateStatusMutation.mutateAsync({ id, status: statusVal })
      toast.success(t('toast.project.taskStatusUpdated'))
    } catch {
      toast.error(t('toast.project.taskStatusUpdateFailed'))
    }
  }

  const handleDeleteTask = (id: number) => {
    setConfirmState({
      open: true,
      message: '确定要删除该任务吗？',
      action: () => {
        deleteTaskMutation.mutateAsync(id)
          .then(() => toast.success(t('toast.project.taskDeleted')))
          .catch(() => toast.error(t('toast.project.taskDeleteFailed')))
      },
      variant: 'danger',
    })
  }

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTaskTitle.trim()) return

    try {
      await createTaskMutation.mutateAsync({
        title: newTaskTitle.trim(),
        description: newTaskDescription.trim() || undefined,
        status: newTaskStatus,
        priority: newTaskPriority,
        assigneeId: newTaskAssigneeId,
        projectId,
        startDate: newTaskStartDate || undefined,
        dueDate: newTaskDueDate || undefined,
        estimatedHours: newTaskEstimatedHours ? Number(newTaskEstimatedHours) : undefined
      })
      toast.success(t('toast.project.taskCreated'))
      setCreateTaskOpen(false)
      // Reset form
      setNewTaskTitle('')
      setNewTaskDescription('')
      setNewTaskStatus(TaskStatus.TODO)
      setNewTaskPriority(TaskPriority.MEDIUM)
      setNewTaskAssigneeId(undefined)
      setNewTaskStartDate('')
      setNewTaskDueDate('')
      setNewTaskEstimatedHours('')
    } catch {
      toast.error(t('toast.project.taskCreateFailed'))
    }
  }

  // Permissions check
  const isExecOrAdmin = ['EXECUTIVE', 'SUPER_ADMIN'].includes(effectiveRole)
  const canManage = isExecOrAdmin || effectiveRole === 'PROJECT_MANAGER' || project?.ownerId === userInfo?.id

  const statusText = project ? getStatusText(project.status) : ''

  const handleArchive = () => {
    setConfirmState({
      open: true,
      message: '确定要归档该项目吗？归档后项目将处于只读状态。',
      action: () => {
        archiveMutation.mutateAsync(projectId)
          .then(() => toast.success(t('toast.project.projectArchived')))
          .catch((err: unknown) => toast.error(err instanceof Error ? err.message : t('toast.project.archiveProjectFailed')))
      },
    })
  }

  const handleRestore = async () => {
    try {
      await restoreMutation.mutateAsync(projectId)
      toast.success(t('toast.project.projectRestored'))
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.project.restoreProjectFailed'))
    }
  }

  const handleDelete = () => {
    setConfirmState({
      open: true,
      message: '警告：确定要永久删除该项目吗？此操作不可撤销，且将删除该项目下的所有关联任务和文档！',
      action: () => {
        deleteMutation.mutateAsync(projectId)
          .then(() => { toast.success(t('toast.project.projectDeleted')); navigate('/projects') })
          .catch((err: unknown) => toast.error(err instanceof Error ? err.message : t('toast.project.deleteProjectFailed')))
      },
      variant: 'danger',
    })
  }

  const handleFormSuccess = () => {
    // Queries automatically refetched by mutations
  }

  if (isProjectLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-32">
        <div className="w-10 h-10 border-4 border-indigo-500/25 border-t-indigo-500 rounded-full animate-spin" />
        <p className="text-zinc-400 font-mono text-xs mt-4">正在载入项目详情...</p>
      </div>
    )
  }

  if (projectError || !project) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
        <div className="w-12 h-12 bg-pink-500/10 border border-pink-500/20 text-pink-400 rounded-full flex items-center justify-center mb-4">
          <AlertIcon className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-semibold text-zinc-200">项目加载失败</h3>
        <p className="text-zinc-400 text-xs mt-1.5 max-w-xs leading-relaxed">
          {projectError?.message || '项目不存在或已被删除，请检查项目ID。'}
        </p>
        <div className="flex gap-3 mt-6">
          <Link to="/projects">
            <Button className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs">
              返回项目列表
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  const members = membersPage?.list || []

  return (
    <div className="flex-1 flex flex-col gap-5">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-mono select-none">
        <Link to="/projects" className="text-zinc-400 hover:text-indigo-400 flex items-center gap-1 transition-colors">
          <ArrowLeft size={13} />
          项目列表
        </Link>
        <span className="text-zinc-700">/</span>
        <span className="text-zinc-300 font-semibold">{project.name}</span>
      </div>

      {/* Project Header card info */}
      <div
        className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5 p-5 bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl"
        style={{
          boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)'
        }}
      >
        <div className="flex items-center gap-4 min-w-0">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-black/30"
            style={{ backgroundColor: project.color || '#6366f1' }}
          >
            <Folder className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-zinc-100 truncate">{project.name}</h1>
            <div className="flex items-center gap-3.5 mt-1">
              <span className="text-[10px] font-mono text-zinc-400 tracking-wider select-none uppercase">
                {project.code}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-800 select-none" />
              <span
                className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-medium`}
                style={{
                  color: project.status === ProjectStatus.ACTIVE ? '#06b6d4' : project.status === ProjectStatus.COMPLETED ? '#22c55e' : '#a1a1aa'
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor: project.status === ProjectStatus.ACTIVE ? '#06b6d4' : project.status === ProjectStatus.COMPLETED ? '#22c55e' : '#a1a1aa'
                  }}
                />
                {statusText}
              </span>
            </div>
          </div>
        </div>

        {canManage && (
          <div className="flex items-center gap-2 shrink-0">
            <Button
              onClick={() => setFormOpen(true)}
              variant="outline"
              className="border-zinc-800 hover:bg-zinc-850 hover:text-zinc-200 text-zinc-400 text-xs py-1.5 h-8 cursor-pointer"
            >
              编辑信息
            </Button>
            {project.status !== ProjectStatus.ARCHIVED ? (
              <Button
                onClick={handleArchive}
                variant="outline"
                className="border-zinc-800 hover:bg-zinc-850 hover:text-zinc-200 text-zinc-400 text-xs py-1.5 h-8 cursor-pointer"
              >
                归档项目
              </Button>
            ) : (
              <Button
                onClick={handleRestore}
                variant="outline"
                className="border-zinc-800 hover:bg-zinc-850 hover:text-zinc-200 text-zinc-400 text-xs py-1.5 h-8 cursor-pointer"
              >
                恢复项目
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Progress Track */}
      <div className="bg-zinc-950/40 p-4 border border-zinc-850 rounded-xl space-y-1.5">
        <div className="flex justify-between items-center text-xs">
          <span className="text-zinc-400 font-mono text-[11px]">项目执行进度</span>
          <span className="text-zinc-100 font-semibold font-mono tracking-wider tabular-nums">
            {project.progress || 0}%
          </span>
        </div>
        <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${project.progress || 0}%`,
              backgroundColor: project.color || '#6366f1'
            }}
          />
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-zinc-850 overflow-x-auto select-none gap-2">
        {(
          [
            { key: 'overview', label: '概览', icon: Compass },
            { key: 'kanban', label: '看板', icon: Layers },
            { key: 'tasks', label: '任务列表', icon: Layers },
            { key: 'documents', label: '文档', icon: FileText },
            { key: 'settings', label: '设置', icon: Settings }
          ] as const
        ).map((tab) => {
          const TabIcon = tab.icon
          const isActive = activeTab === tab.key
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-mono border-b-2 tracking-wider transition-all cursor-pointer ${
                isActive
                  ? 'border-indigo-500 text-indigo-400 font-semibold bg-zinc-900/10'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <TabIcon size={14} />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab Panel Content */}
      <div className="mt-2">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 cols: Info and activity */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              <ProjectInfoCard
                project={project}
                onEdit={() => setFormOpen(true)}
              />
              <ProjectActivityTimeline
                activities={project.recentActivities || []}
              />
            </div>
            {/* Right 4 cols: Statistics & quick member count */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              <ProjectStatisticsCard
                statistics={statistics}
                loading={isStatsLoading}
              />
              <ProjectMemberList
                projectId={projectId}
                members={members}
                loading={isMembersLoading}
                canManage={canManage}
                onAddMember={async (userId, roleId, remark) => {
                  await addMemberMutation.mutateAsync({ userId, roleId, remark })
                }}
                onUpdateRole={async (userId, roleId) => {
                  await updateMemberRoleMutation.mutateAsync({ userId, roleId })
                }}
                onRemoveMember={async (userId) => {
                  await removeMemberMutation.mutateAsync(userId)
                }}
              />
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <ProjectSettingsPanel
            project={project}
            canManage={canManage}
            onArchive={handleArchive}
            onRestore={handleRestore}
            onDelete={handleDelete}
          />
        )}

        {activeTab === 'tasks' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-zinc-100">任务列表</h3>
              <Button
                onClick={() => setCreateTaskOpen(true)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                新建任务
              </Button>
            </div>
            <TaskFilterBar
              keyword={taskKeyword}
              onKeywordChange={setTaskKeyword}
              status={taskStatus}
              onStatusChange={setTaskStatus}
              priority={taskPriority}
              onPriorityChange={setTaskPriority}
              viewMode="list"
              onViewModeChange={() => {}}
            />
            {isTasksLoading ? (
              <div className="py-10 text-center text-sm text-zinc-550">
                正在载入任务数据...
              </div>
            ) : (
              <TaskListView
                tasks={projectTasks}
                onSelectTask={setActiveTaskId}
                onEditTask={setActiveTaskId}
                onDeleteTask={handleDeleteTask}
              />
            )}
          </div>
        )}

        {activeTab === 'kanban' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-zinc-100">任务看板</h3>
              <Button
                onClick={() => setCreateTaskOpen(true)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                新建任务
              </Button>
            </div>
            <TaskFilterBar
              keyword={taskKeyword}
              onKeywordChange={setTaskKeyword}
              status={taskStatus}
              onStatusChange={setTaskStatus}
              priority={taskPriority}
              onPriorityChange={setTaskPriority}
              viewMode="kanban"
              onViewModeChange={() => {}}
            />
            {isTasksLoading ? (
              <div className="py-10 text-center text-sm text-zinc-550">
                正在载入看板数据...
              </div>
            ) : (
              <TaskKanbanView
                tasks={projectTasks}
                onSelectTask={setActiveTaskId}
                onUpdateTaskStatus={handleUpdateTaskStatus}
              />
            )}
          </div>
        )}

        {/* Roadmap Roadmap/Tasks placeholder tabs */}
        {activeTab === 'documents' && (
          <div className="flex flex-col items-center justify-center py-24 border border-dashed border-zinc-850 rounded-xl bg-zinc-900/10 text-center">
            <Lock className="w-8 h-8 text-zinc-400 mb-3" />
            <h3 className="text-sm font-semibold text-zinc-300">子模块重构中 (COMING_SOON)</h3>
            <p className="text-xs text-zinc-400 font-mono mt-1.5 max-w-sm leading-relaxed">
              文档中心属于重构蓝图中的下一阶段，将很快与您见面。
            </p>
          </div>
        )}
      </div>

      {/* Project Form Modal for Editing */}
      <ProjectFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        project={project}
        onSuccess={handleFormSuccess}
        onCreate={async (data) => {
          await addMemberMutation.mutateAsync(data)
        }}
        onUpdate={async (id, data) => {
          await updateMutation.mutateAsync(data)
        }}
      />

      {/* Task Create Dialog */}
      <Dialog open={createTaskOpen} onOpenChange={setCreateTaskOpen}>
        <DialogContent className="sm:max-w-[500px] bg-zinc-950 border border-zinc-800 text-zinc-100">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-zinc-150">新建项目任务</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateTask} className="space-y-4 py-2">
            <div className="space-y-1">
              <Label className="text-xs text-zinc-400">任务标题</Label>
              <Input
                required
                placeholder="请输入任务标题..."
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                className="bg-zinc-900 border-zinc-800 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-zinc-400">描述</Label>
              <textarea
                placeholder="请输入任务详情说明..."
                value={newTaskDescription}
                onChange={(e) => setNewTaskDescription(e.target.value)}
                className="w-full h-20 bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm focus:border-indigo-500 focus:outline-none text-zinc-200"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs text-zinc-400">工作状态</Label>
                <select
                  value={newTaskStatus}
                  onChange={(e) => setNewTaskStatus(toStatus(e.target.value) ?? TaskStatus.TODO)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:outline-none cursor-pointer"
                >
                  <option value="TODO">待办</option>
                  <option value="IN_PROGRESS">进行中</option>
                  <option value="TESTING">测试中</option>
                  <option value="DONE">已完成</option>
                  <option value="CANCELLED">已取消</option>
                  <option value="BLOCKED">已阻塞</option>
                  <option value="CLOSED">已关闭</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-zinc-400">优先级</Label>
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(toPriority(e.target.value) ?? TaskPriority.MEDIUM)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:outline-none cursor-pointer"
                >
                  <option value="LOW">低</option>
                  <option value="MEDIUM">中</option>
                  <option value="HIGH">高</option>
                  <option value="URGENT">紧急</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-zinc-400">负责人</Label>
              <select
                value={newTaskAssigneeId || ''}
                onChange={(e) => setNewTaskAssigneeId(e.target.value ? Number(e.target.value) : undefined)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:outline-none cursor-pointer"
              >
                <option value="">未指派</option>
                {members.map(m => (
                  <option key={m.userId} value={m.userId}>{m.realName || m.username}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs text-zinc-400">开始日期</Label>
                <input
                  type="date"
                  value={newTaskStartDate}
                  onChange={(e) => setNewTaskStartDate(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-zinc-400">截止日期</Label>
                <input
                  type="date"
                  value={newTaskDueDate}
                  onChange={(e) => setNewTaskDueDate(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:outline-none"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-zinc-400">预计工时 (小时)</Label>
              <Input
                type="number"
                value={newTaskEstimatedHours}
                onChange={(e) => setNewTaskEstimatedHours(e.target.value)}
                className="bg-zinc-900 border-zinc-800 text-xs h-9"
                placeholder="例如：8"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setCreateTaskOpen(false)}
                className="text-xs h-9 cursor-pointer"
              >
                取消
              </Button>
              <Button
                type="submit"
                disabled={createTaskMutation.isPending}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-9 cursor-pointer"
              >
                创建任务
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Task Detail Drawer */}
      {selectedTask && (
        <TaskDetailDrawer
          open={!!activeTaskId}
          onClose={() => setActiveTaskId(null)}
          task={selectedTask}
          onSelectTask={setActiveTaskId}
        />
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

// Simple placeholder Alert Icon
const AlertIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
)

export default ProjectDetail
