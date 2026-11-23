import React, { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";

interface ConfirmState {
  open: boolean;
  message: string;
  action: () => void;
  variant?: "danger" | "default";
}
import {
  ArrowLeft,
  Folder,
  Lock,
  Layers,
  FileText,
  Settings,
  Compass,
  Plus,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import {
  useProject,
  useProjectMembers,
  useProjectStatistics,
  useCreateProject,
  useUpdateProject,
  useDeleteProject,
  useArchiveProject,
  useRestoreProject,
  useAddProjectMember,
  useUpdateProjectMemberRole,
  useRemoveProjectMember,
} from "@/hooks/useProject";
import {
  useTasks,
  useUpdateTaskStatusMutationGeneral,
  useDeleteTaskMutation,
  useCreateTaskMutation,
} from "@/hooks/useTask";
import { TaskFilterBar } from "./components/TaskFilterBar";
import { TaskListView } from "./components/TaskListView";
import { TaskKanbanView } from "./components/TaskKanbanView";
import { TaskDetailDrawer } from "./components/TaskDetailDrawer";
import { TaskStatus, TaskPriority } from "@/types/task";
import { getStatusText } from "@/pages/project/components/utils";
import { ProjectStatus } from "@/types/project";

const TASK_STATUS_VALUES: readonly TaskStatus[] = Object.values(TaskStatus);
const TASK_PRIORITY_VALUES: readonly TaskPriority[] =
  Object.values(TaskPriority);
function isStatus(v: string): v is TaskStatus {
  return TASK_STATUS_VALUES.some((s) => s === v);
}
function isPriority(v: string): v is TaskPriority {
  return TASK_PRIORITY_VALUES.some((p) => p === v);
}
function toStatus(v: string): TaskStatus | undefined {
  return isStatus(v) ? v : undefined;
}
function toPriority(v: string): TaskPriority | undefined {
  return isPriority(v) ? v : undefined;
}
import { Button } from "@/components/ui/button";
import { ProjectInfoCard } from "./components/ProjectInfoCard";
import { ProjectStatisticsCard } from "./components/ProjectStatisticsCard";
import { ProjectActivityTimeline } from "./components/ProjectActivityTimeline";
import { ProjectMemberList } from "./components/ProjectMemberList";
import { ProjectFormModal } from "./components/ProjectFormModal";
import { ProjectSettingsPanel } from "./components/ProjectSettingsPanel";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export const ProjectDetail = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  // 脏 URL（非数字 id）归一为 0：query enabled 以 !!projectId 判定即不再发 /projects/NaN 请求，页面落入"加载失败"分支
  const projectId = Number.isFinite(Number(id)) ? Number(id) : 0;
  const navigate = useNavigate();
  const { userInfo, hasPermission } = useAuthStore();

  // Tabs state: overview, kanban, tasks, documents, settings
  const [activeTab, setActiveTab] = useState<
    "overview" | "kanban" | "tasks" | "documents" | "settings"
  >("overview");
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    open: false,
    message: "",
    action: () => {},
  });
  const [formOpen, setFormOpen] = useState(false);

  // Task specific states
  const [taskKeyword, setTaskKeyword] = useState("");
  const [taskStatus, setTaskStatus] = useState("ALL");
  const [taskPriority, setTaskPriority] = useState("ALL");
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDescription, setNewTaskDescription] = useState("");
  const [newTaskStatus, setNewTaskStatus] = useState<TaskStatus>(
    TaskStatus.TODO,
  );
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>(
    TaskPriority.MEDIUM,
  );
  const [newTaskAssigneeId, setNewTaskAssigneeId] = useState<
    number | undefined
  >(undefined);
  const [newTaskStartDate, setNewTaskStartDate] = useState("");
  const [newTaskDueDate, setNewTaskDueDate] = useState("");
  const [newTaskEstimatedHours, setNewTaskEstimatedHours] = useState("");

  // API Queries
  const {
    data: project,
    isLoading: isProjectLoading,
    error: projectError,
  } = useProject(projectId);
  const { data: membersPage, isLoading: isMembersLoading } =
    useProjectMembers(projectId);
  const { data: statistics, isLoading: isStatsLoading } =
    useProjectStatistics(projectId);

  const { data: tasksData, isLoading: isTasksLoading } = useTasks(projectId, {
    keyword: taskKeyword || undefined,
    status: toStatus(taskStatus),
    priority: toPriority(taskPriority),
  });
  const projectTasks = tasksData?.list || [];
  const selectedTask = projectTasks.find((t) => t.id === activeTaskId);

  // Mutations
  const createMutation = useCreateProject();
  const updateMutation = useUpdateProject(projectId);
  const deleteMutation = useDeleteProject();
  const archiveMutation = useArchiveProject();
  const restoreMutation = useRestoreProject();
  const addMemberMutation = useAddProjectMember(projectId);
  const updateMemberRoleMutation = useUpdateProjectMemberRole(projectId);
  const removeMemberMutation = useRemoveProjectMember(projectId);

  const createTaskMutation = useCreateTaskMutation();
  const updateStatusMutation = useUpdateTaskStatusMutationGeneral();
  const deleteTaskMutation = useDeleteTaskMutation();

  const handleUpdateTaskStatus = async (id: number, statusVal: TaskStatus) => {
    try {
      await updateStatusMutation.mutateAsync({ id, status: statusVal });
      toast.success(t("toast.project.taskStatusUpdated"));
    } catch {
      toast.error(t("toast.project.taskStatusUpdateFailed"));
    }
  };

  const handleDeleteTask = (id: number) => {
    setConfirmState({
      open: true,
      message: t("views.project.detail.confirmDeleteTask"),
      action: () => {
        deleteTaskMutation
          .mutateAsync(id)
          .then(() => toast.success(t("toast.project.taskDeleted")))
          .catch(() => toast.error(t("toast.project.taskDeleteFailed")));
      },
      variant: "danger",
    });
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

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
        estimatedHours: newTaskEstimatedHours
          ? Number(newTaskEstimatedHours)
          : undefined,
      });
      toast.success(t("toast.project.taskCreated"));
      setCreateTaskOpen(false);
      // Reset form
      setNewTaskTitle("");
      setNewTaskDescription("");
      setNewTaskStatus(TaskStatus.TODO);
      setNewTaskPriority(TaskPriority.MEDIUM);
      setNewTaskAssigneeId(undefined);
      setNewTaskStartDate("");
      setNewTaskDueDate("");
      setNewTaskEstimatedHours("");
    } catch {
      toast.error(t("toast.project.taskCreateFailed"));
    }
  };

  // Permissions check
  const canManage =
    hasPermission("project:write") || project?.ownerId === userInfo?.id;

  const statusText = project ? getStatusText(project.status) : "";

  const handleArchive = async () => {
    setConfirmState({
      open: true,
      message: t("views.project.detail.confirmArchiveProject"),
      action: () => {
        archiveMutation
          .mutateAsync(projectId)
          .then(() => toast.success(t("toast.project.projectArchived")))
          .catch((err: unknown) =>
            toast.error(
              err instanceof Error
                ? err.message
                : t("toast.project.archiveProjectFailed"),
            ),
          );
      },
    });
  };

  const handleRestore = async () => {
    try {
      await restoreMutation.mutateAsync(projectId);
      toast.success(t("toast.project.projectRestored"));
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : t("toast.project.restoreProjectFailed"),
      );
    }
  };

  const handleDelete = async () => {
    setConfirmState({
      open: true,
      message: t("views.project.detail.confirmDeleteProject"),
      action: () => {
        deleteMutation
          .mutateAsync(projectId)
          .then(() => {
            toast.success(t("toast.project.projectDeleted"));
            navigate("/projects");
          })
          .catch((err: unknown) =>
            toast.error(
              err instanceof Error
                ? err.message
                : t("toast.project.deleteProjectFailed"),
            ),
          );
      },
      variant: "danger",
    });
  };

  const handleFormSuccess = () => {
    // Queries automatically refetched by mutations
  };

  if (isProjectLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-32">
        <div className="w-10 h-10 border-4 border-indigo-500/25 border-t-indigo-500 rounded-full animate-spin" />
        <p className="text-zinc-400 font-mono text-xs mt-4">
          {t("views.project.detail.loadingProject")}
        </p>
      </div>
    );
  }

  if (projectError || !project) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
        <div className="w-12 h-12 bg-pink-500/10 border border-pink-500/20 text-pink-400 rounded-full flex items-center justify-center mb-4">
          <AlertIcon className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-semibold text-zinc-200">
          {t("views.project.detail.loadFailed")}
        </h3>
        <p className="text-zinc-400 text-xs mt-1.5 max-w-xs leading-relaxed">
          {projectError?.message || t("views.project.detail.loadFailedDesc")}
        </p>
        <div className="flex gap-3 mt-6">
          <Link to="/projects">
            <Button className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs">
              {t("views.project.detail.backToList")}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const members = membersPage?.list || [];

  return (
    <div className="flex-1 flex flex-col gap-5">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-mono select-none">
        <Link
          to="/projects"
          className="text-zinc-400 hover:text-indigo-400 flex items-center gap-1 transition-colors"
        >
          <ArrowLeft size={13} />
          {t("views.project.detail.breadcrumbProjects")}
        </Link>
        <span className="text-zinc-700">/</span>
        <span className="text-zinc-300 font-semibold">{project.name}</span>
      </div>

      {/* Project Header card info */}
      <div
        className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5 p-5 bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl"
        style={{
          boxShadow: "inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)",
        }}
      >
        <div className="flex items-center gap-4 min-w-0">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-black/30"
            style={{ backgroundColor: project.color || "#6366f1" }}
          >
            <Folder className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-zinc-100 truncate">
              {project.name}
            </h1>
            <div className="flex items-center gap-3.5 mt-1">
              <span className="text-[10px] font-mono text-zinc-400 tracking-wider select-none uppercase">
                {project.code}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-800 select-none" />
              <span
                className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-medium`}
                style={{
                  color:
                    project.status === ProjectStatus.ACTIVE
                      ? "#06b6d4"
                      : project.status === ProjectStatus.COMPLETED
                        ? "#22c55e"
                        : "#a1a1aa",
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor:
                      project.status === ProjectStatus.ACTIVE
                        ? "#06b6d4"
                        : project.status === ProjectStatus.COMPLETED
                          ? "#22c55e"
                          : "#a1a1aa",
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
              {t("views.project.detail.editInfo")}
            </Button>
            {project.status !== ProjectStatus.ARCHIVED ? (
              <Button
                onClick={handleArchive}
                variant="outline"
                className="border-zinc-800 hover:bg-zinc-850 hover:text-zinc-200 text-zinc-400 text-xs py-1.5 h-8 cursor-pointer"
              >
                {t("views.project.detail.archiveProject")}
              </Button>
            ) : (
              <Button
                onClick={handleRestore}
                variant="outline"
                className="border-zinc-800 hover:bg-zinc-850 hover:text-zinc-200 text-zinc-400 text-xs py-1.5 h-8 cursor-pointer"
              >
                {t("views.project.detail.restoreProject")}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Progress Track */}
      <div className="bg-zinc-950/40 p-4 border border-zinc-850 rounded-xl space-y-1.5">
        <div className="flex justify-between items-center text-xs">
          <span className="text-zinc-400 font-mono text-[11px]">
            {t("views.project.detail.executionProgress")}
          </span>
          <span className="text-zinc-100 font-semibold font-mono tracking-wider tabular-nums">
            {project.progress || 0}%
          </span>
        </div>
        <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${project.progress || 0}%`,
              backgroundColor: project.color || "#6366f1",
            }}
          />
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-zinc-850 overflow-x-auto select-none gap-2">
        {(
          [
            {
              key: "overview",
              label: t("views.project.detail.tabOverview"),
              icon: Compass,
            },
            {
              key: "kanban",
              label: t("views.project.detail.tabKanban"),
              icon: Layers,
            },
            {
              key: "tasks",
              label: t("views.project.detail.tabTasks"),
              icon: Layers,
            },
            {
              key: "documents",
              label: t("views.project.detail.tabDocuments"),
              icon: FileText,
            },
            {
              key: "settings",
              label: t("views.project.detail.tabSettings"),
              icon: Settings,
            },
          ] as const
        ).map((tab) => {
          const TabIcon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-mono border-b-2 tracking-wider transition-all cursor-pointer ${
                isActive
                  ? "border-indigo-500 text-indigo-400 font-semibold bg-zinc-900/10"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <TabIcon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Panel Content */}
      <div className="mt-2">
        {activeTab === "overview" && (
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
                  await addMemberMutation.mutateAsync({
                    userId,
                    roleId,
                    remark,
                  });
                }}
                onUpdateRole={async (userId, roleId) => {
                  await updateMemberRoleMutation.mutateAsync({
                    userId,
                    roleId,
                  });
                }}
                onRemoveMember={async (userId) => {
                  await removeMemberMutation.mutateAsync(userId);
                }}
              />
            </div>
          </div>
        )}

        {activeTab === "settings" && (
          <ProjectSettingsPanel
            project={project}
            canManage={canManage}
            onArchive={handleArchive}
            onRestore={handleRestore}
            onDelete={handleDelete}
          />
        )}

        {activeTab === "tasks" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-zinc-100">
                {t("views.project.detail.taskListTitle")}
              </h3>
              <Button
                onClick={() => setCreateTaskOpen(true)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                {t("views.project.detail.addTaskButton")}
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
                {t("views.project.detail.loadingTasks")}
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

        {activeTab === "kanban" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-zinc-100">
                {t("views.project.detail.taskKanbanTitle")}
              </h3>
              <Button
                onClick={() => setCreateTaskOpen(true)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                {t("views.project.detail.addTaskButton")}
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
                {t("views.project.detail.loadingKanban")}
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
        {activeTab === "documents" && (
          <div className="flex flex-col items-center justify-center py-24 border border-dashed border-zinc-850 rounded-xl bg-zinc-900/10 text-center">
            <Lock className="w-8 h-8 text-zinc-400 mb-3" />
            <h3 className="text-sm font-semibold text-zinc-300">
              {t("views.project.detail.docsComingSoon")}
            </h3>
            <p className="text-xs text-zinc-400 font-mono mt-1.5 max-w-sm leading-relaxed">
              {t("views.project.detail.docsComingSoonDesc")}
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
          await createMutation.mutateAsync(data);
        }}
        onUpdate={async (_id, data) => {
          await updateMutation.mutateAsync(data);
        }}
      />

      {/* Task Create Dialog */}
      <Dialog open={createTaskOpen} onOpenChange={setCreateTaskOpen}>
        <DialogContent className="sm:max-w-[500px] bg-zinc-950 border border-zinc-800 text-zinc-100">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-zinc-150">
              {t("views.project.detail.createTaskTitle")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateTask} className="space-y-4 py-2">
            <div className="space-y-1">
              <Label className="text-xs text-zinc-400">
                {t("views.project.detail.taskTitleLabel")}
              </Label>
              <Input
                required
                placeholder={t("views.project.detail.taskTitlePlaceholder")}
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                className="bg-zinc-900 border-zinc-800 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-zinc-400">
                {t("views.project.detail.descriptionLabel")}
              </Label>
              <textarea
                placeholder={t("views.project.detail.descriptionPlaceholder")}
                value={newTaskDescription}
                onChange={(e) => setNewTaskDescription(e.target.value)}
                className="w-full h-20 bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm focus:border-indigo-500 focus:outline-none text-zinc-200"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs text-zinc-400">
                  {t("views.project.detail.statusLabel")}
                </Label>
                <select
                  value={newTaskStatus}
                  onChange={(e) =>
                    setNewTaskStatus(
                      toStatus(e.target.value) ?? TaskStatus.TODO,
                    )
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:outline-none cursor-pointer"
                >
                  <option value="TODO">
                    {t("views.project.detail.statusTodo")}
                  </option>
                  <option value="IN_PROGRESS">
                    {t("views.project.detail.statusInProgress")}
                  </option>
                  <option value="TESTING">
                    {t("views.project.detail.statusTesting")}
                  </option>
                  <option value="DONE">
                    {t("views.project.detail.statusDone")}
                  </option>
                  <option value="CANCELLED">
                    {t("views.project.detail.statusCancelled")}
                  </option>
                  <option value="BLOCKED">
                    {t("views.project.detail.statusBlocked")}
                  </option>
                  <option value="CLOSED">
                    {t("views.project.detail.statusClosed")}
                  </option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-zinc-400">
                  {t("views.project.detail.priorityLabel")}
                </Label>
                <select
                  value={newTaskPriority}
                  onChange={(e) =>
                    setNewTaskPriority(
                      toPriority(e.target.value) ?? TaskPriority.MEDIUM,
                    )
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:outline-none cursor-pointer"
                >
                  <option value="LOW">
                    {t("views.project.detail.priorityLow")}
                  </option>
                  <option value="MEDIUM">
                    {t("views.project.detail.priorityMedium")}
                  </option>
                  <option value="HIGH">
                    {t("views.project.detail.priorityHigh")}
                  </option>
                  <option value="URGENT">
                    {t("views.project.detail.priorityUrgent")}
                  </option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-zinc-400">
                {t("views.project.detail.assigneeLabel")}
              </Label>
              <select
                value={newTaskAssigneeId || ""}
                onChange={(e) =>
                  setNewTaskAssigneeId(
                    e.target.value ? Number(e.target.value) : undefined,
                  )
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:outline-none cursor-pointer"
              >
                <option value="">{t("views.project.detail.unassigned")}</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.realName || m.username}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs text-zinc-400">
                  {t("views.project.detail.startDateLabel")}
                </Label>
                <input
                  type="date"
                  value={newTaskStartDate}
                  onChange={(e) => setNewTaskStartDate(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-zinc-400">
                  {t("views.project.detail.dueDateLabel")}
                </Label>
                <input
                  type="date"
                  value={newTaskDueDate}
                  onChange={(e) => setNewTaskDueDate(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:outline-none"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-zinc-400">
                {t("views.project.detail.estimatedHoursLabel")}
              </Label>
              <Input
                type="number"
                value={newTaskEstimatedHours}
                onChange={(e) => setNewTaskEstimatedHours(e.target.value)}
                className="bg-zinc-900 border-zinc-800 text-xs h-9"
                placeholder={t(
                  "views.project.detail.estimatedHoursPlaceholder",
                )}
              />
            </div>
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setCreateTaskOpen(false)}
                className="text-xs h-9 cursor-pointer"
              >
                {t("views.project.detail.cancelButton")}
              </Button>
              <Button
                type="submit"
                disabled={createTaskMutation.isPending}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-9 cursor-pointer"
              >
                {t("views.project.detail.createTaskButton")}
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
        onConfirm={() => {
          confirmState.action();
          setConfirmState((s) => ({ ...s, open: false }));
        }}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  );
};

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
);

export default ProjectDetail;
