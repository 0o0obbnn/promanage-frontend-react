import React, { useState } from 'react';
import { useAuthStore } from '@/stores/useAuthStore';
import {
  useTasks,
  useDeleteTaskMutation,
  useUpdateTaskStatusMutationGeneral,
} from '@/hooks/useTask';
import { TaskListView } from '../project/components/TaskListView';
import { TaskKanbanView } from '../project/components/TaskKanbanView';
import { TaskFilterBar } from '../project/components/TaskFilterBar';
import { TaskDetailDrawer } from '../project/components/TaskDetailDrawer';
import { TaskStatus, TaskPriority } from '@/types/task';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Pagination } from '@/components/common/Pagination';
import { usePagination } from '@/lib/pagination';

interface ConfirmState {
  open: boolean;
  message: string;
  action: () => void;
  variant?: 'danger' | 'default';
}

const TASK_STATUS_VALUES: readonly TaskStatus[] = Object.values(TaskStatus);
const TASK_PRIORITY_VALUES: readonly TaskPriority[] = Object.values(TaskPriority);
function pickStatus(v: string): TaskStatus | undefined {
  for (const s of TASK_STATUS_VALUES) if (s === v) return s;
  return undefined;
}
function pickPriority(v: string): TaskPriority | undefined {
  for (const p of TASK_PRIORITY_VALUES) if (p === v) return p;
  return undefined;
}

export const TaskWorkspace: React.FC = () => {
  const { t } = useTranslation();
  const userInfo = useAuthStore(state => state.userInfo);
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('ALL');
  const [priority, setPriority] = useState('ALL');
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState>({ open: false, message: '', action: () => {} });
  const { page, pageSize, setPage } = usePagination(10);

  // Queries
  const { data, isLoading } = useTasks(undefined, {
    assigneeId: userInfo?.id || undefined,
    keyword: keyword || undefined,
    status: pickStatus(status),
    priority: pickPriority(priority),
    page,
    pageSize,
  });

  const tasks = data?.list || [];
  const selectedTask = tasks.find(t => t.id === activeTaskId);

  // Mutations
  const deleteTaskMutation = useDeleteTaskMutation();
  const updateStatusMutation = useUpdateTaskStatusMutationGeneral();

  const handleDeleteTask = (id: number) => {
    setConfirmState({
      open: true,
      message: t('views.task.deleteConfirm'),
      action: () => {
        deleteTaskMutation.mutateAsync(id)
          .then(() => toast.success(t('toast.task.deleteSuccess')))
          .catch(() => toast.error(t('toast.task.deleteFailed')));
      },
      variant: 'danger',
    });
  };

  const handleUpdateTaskStatus = async (id: number, newStatus: TaskStatus) => {
    try {
      await updateStatusMutation.mutateAsync({ id, status: newStatus });
      toast.success(t('toast.task.statusUpdateSuccess'));
    } catch {
      toast.error(t('toast.task.statusUpdateFailed'));
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-zinc-100">{t('views.task.title')}</h2>
        <p className="text-xs text-zinc-400 mt-1">{t('views.task.subtitle')}</p>
      </div>

      <TaskFilterBar
        keyword={keyword}
        onKeywordChange={setKeyword}
        status={status}
        onStatusChange={setStatus}
        priority={priority}
        onPriorityChange={setPriority}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {isLoading ? (
        <div className="py-20 text-center text-sm text-zinc-550">
          {t('views.task.loadingTasks')}
        </div>
      ) : viewMode === 'list' ? (
        <TaskListView
          tasks={tasks}
          onSelectTask={setActiveTaskId}
          onEditTask={setActiveTaskId}
          onDeleteTask={handleDeleteTask}
        />
      ) : (
        <TaskKanbanView
          tasks={tasks}
          onSelectTask={setActiveTaskId}
          onUpdateTaskStatus={handleUpdateTaskStatus}
        />
      )}

      <Pagination
        total={data?.total || 0}
        page={page}
        pageSize={pageSize}
        totalPages={data?.totalPages}
        onPrev={() => setPage(page - 1)}
        onNext={() => setPage(page + 1)}
      />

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
        onConfirm={() => { confirmState.action(); setConfirmState((s) => ({ ...s, open: false })); }}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  );
};

export default TaskWorkspace;
