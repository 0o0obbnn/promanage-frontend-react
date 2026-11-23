import React from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, ChevronLeft, ChevronRight, User } from 'lucide-react';
import type { Task } from '@/types/task';
import { TaskStatus, TaskPriority } from '@/types/task';
import { useAuthStore } from '@/stores/useAuthStore';
import { can } from '@/lib/permissions';

interface TaskKanbanViewProps {
  tasks: Task[];
  onSelectTask: (id: number) => void;
  onUpdateTaskStatus: (id: number, status: TaskStatus) => void;
}

// dragstart 触发即携带 DataTransfer；用结构事实收窄 framer 的宽事件联合（绕开 in 收窄的 unknown）
function hasDataTransfer(
  e: MouseEvent | TouchEvent | PointerEvent,
): e is MouseEvent & { dataTransfer: DataTransfer } {
  return 'dataTransfer' in e;
}

const COLUMNS = [
  { id: TaskStatus.TODO, titleKey: 'statusTodo', color: 'border-t-zinc-500/70', bg: 'bg-zinc-500/10' },
  { id: TaskStatus.IN_PROGRESS, titleKey: 'statusInProgress', color: 'border-t-indigo-500', bg: 'bg-indigo-500/10' },
  { id: TaskStatus.TESTING, titleKey: 'statusTesting', color: 'border-t-amber-500', bg: 'bg-amber-500/10' },
  { id: TaskStatus.BLOCKED, titleKey: 'statusBlockedShort', color: 'border-t-amber-500', bg: 'bg-amber-500/10' },
  { id: TaskStatus.DONE, titleKey: 'statusDone', color: 'border-t-emerald-500', bg: 'bg-emerald-500/10' },
  { id: TaskStatus.CANCELLED, titleKey: 'statusCancelled', color: 'border-t-zinc-500', bg: 'bg-zinc-500/10' },
  { id: TaskStatus.CLOSED, titleKey: 'statusClosed', color: 'border-t-slate-500', bg: 'bg-slate-500/10' },
];

export const TaskKanbanView: React.FC<TaskKanbanViewProps> = ({
  tasks,
  onSelectTask,
  onUpdateTaskStatus,
}) => {
  const { t } = useTranslation();

  const PRIORITY_LABELS: Record<TaskPriority, string> = {
    [TaskPriority.LOW]: t('views.project.tasks.priorityLow'),
    [TaskPriority.MEDIUM]: t('views.project.tasks.priorityMedium'),
    [TaskPriority.HIGH]: t('views.project.tasks.priorityHigh'),
    [TaskPriority.URGENT]: t('views.project.tasks.priorityUrgent'),
  };
  // Permission: drag-drop 状态变更为写操作,无 task:update 时禁用交互
  const permissions = useAuthStore((s) => s.permissions);
  const userInfo = useAuthStore((s) => s.userInfo);
  const roleCodes = (userInfo?.roles ?? []).map((r) => r.roleCode);
  const canUpdateTask = can(permissions, ['task:update'], true, roleCodes);

  // framer-motion 声明 onDragStart 为手势回调（DOM MouseEvent | TouchEvent | PointerEvent），
  // 仅在 draggable 为真时才把 dragstart 监听转发进 React（filter-props），触发时事件带 dataTransfer
  const handleDragStart = (e: MouseEvent | TouchEvent | PointerEvent, id: number) => {
    if (!canUpdateTask) return;
    if (hasDataTransfer(e)) e.dataTransfer.setData('text/plain', String(id));
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!canUpdateTask) return;
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    if (!canUpdateTask) return;
    const taskIdStr = e.dataTransfer.getData('text/plain');
    if (taskIdStr) {
      onUpdateTaskStatus(Number(taskIdStr), status);
    }
  };

  // C4 (WCAG 2.1.1): keyboard alternative to drag — move task to the previous/next
  // status column. Performs the same action as dropping the card on the adjacent column.
  const moveTaskToAdjacentColumn = (task: Task, direction: -1 | 1) => {
    if (!canUpdateTask) return;
    const currentIndex = COLUMNS.findIndex((c) => c.id === task.status);
    if (currentIndex === -1) return;
    const targetIndex = currentIndex + direction;
    if (targetIndex < 0 || targetIndex >= COLUMNS.length) return;
    const target = COLUMNS[targetIndex];
    if (!target) return;
    onUpdateTaskStatus(task.id, target.id);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4 pt-4">
      {COLUMNS.map((col, colIndex) => {
        const colTasks = tasks.filter(t => t.status === col.id);
        return (
          <div
            key={col.id}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, col.id)}
            className="flex flex-col bg-zinc-900/10 border border-zinc-850 rounded-xl p-3 min-h-[500px]"
          >
            <div className="flex items-center justify-between mb-3 border-b border-zinc-850 pb-2">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${
                  col.id === TaskStatus.TODO ? 'bg-zinc-500/70' :
                  col.id === TaskStatus.IN_PROGRESS ? 'bg-indigo-500' :
                  col.id === TaskStatus.TESTING ? 'bg-amber-500' :
                  col.id === TaskStatus.BLOCKED ? 'bg-amber-500' :
                  col.id === TaskStatus.DONE ? 'bg-emerald-500' :
                  col.id === TaskStatus.CANCELLED ? 'bg-zinc-500' :
                  'bg-slate-500'
                }`} />
                <h4 className="font-bold text-sm text-zinc-300">{t(`views.project.tasks.${col.titleKey}`)}</h4>
              </div>
              <span className="text-xs text-zinc-400 font-mono bg-zinc-900 px-2 py-0.5 rounded-md border border-zinc-800">
                {colTasks.length}
              </span>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto max-h-[70vh] pr-1">
              {colTasks.length === 0 ? (
                <div className="text-center py-12 text-zinc-650 text-xs border border-dashed border-zinc-850/60 rounded-xl">
                  {t('views.project.tasks.dragHere')}
                </div>
              ) : (
                <AnimatePresence mode="popLayout">
                {colTasks.map((task) => (
                  <motion.div
                    key={task.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                    draggable={canUpdateTask}
                    onDragStart={(e) => handleDragStart(e, task.id)}
                    onClick={() => onSelectTask(task.id)}
                    className={`bg-zinc-900/40 border-t-2 ${col.color} border-x border-b border-zinc-850 hover:border-zinc-700/80 rounded-xl p-4 shadow-lg ${canUpdateTask ? 'cursor-grab active:cursor-grabbing' : ''} hover:shadow-indigo-950/10 transition-[border-color,box-shadow] duration-200 group`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="font-mono text-[10px] text-zinc-400 font-bold group-hover:text-zinc-400 transition-colors">
                        #{task.id}
                      </span>
                      <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        task.priority === TaskPriority.URGENT ? 'text-rose-400 bg-rose-950/20 border border-rose-900/40' :
                        task.priority === TaskPriority.HIGH ? 'text-orange-400 bg-orange-950/20 border border-orange-900/40' :
                        task.priority === TaskPriority.MEDIUM ? 'text-blue-400 bg-blue-950/20 border border-blue-900/40' :
                        'text-zinc-400 bg-zinc-900 border border-zinc-800'
                      }`}>
                        {PRIORITY_LABELS[task.priority] || task.priority}
                      </span>
                    </div>
                    <h5 className="font-bold text-sm text-zinc-200 line-clamp-2 mb-2 group-hover:text-white transition-colors">
                      {task.title}
                    </h5>
                    {task.description && (
                      <p className="text-zinc-400 text-xs line-clamp-2 mb-3">
                        {task.description}
                      </p>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-2 border-t border-zinc-850/60">
                      <span className="flex items-center gap-1 font-mono text-[10px]">
                        <Calendar className="w-3.5 h-3.5 text-zinc-550" />
                        {task.dueDate ? task.dueDate.substring(0, 10) : t('views.project.tasks.noDeadline')}
                      </span>
                      <span className="flex items-center gap-1 bg-zinc-950 px-2 py-0.5 rounded-full border border-zinc-850/50">
                        <User className="w-3 h-3 text-zinc-400" />
                        {task.assignee?.name || t('views.project.common.unassigned')}
                      </span>
                    </div>

                    {/* C4 (WCAG 2.1.1): 键盘可达的移动按钮,替代鼠标拖拽以变更状态 */}
                    {canUpdateTask && (
                      <div className="flex justify-end gap-1 mt-2">
                        <button
                          type="button"
                          className="p-1 rounded hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          aria-label={t('views.project.tasks.movePrev')}
                          disabled={colIndex === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            moveTaskToAdjacentColumn(task, -1);
                          }}
                        >
                          <ChevronLeft size={14} />
                        </button>
                        <button
                          type="button"
                          className="p-1 rounded hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          aria-label={t('views.project.tasks.moveNext')}
                          disabled={colIndex === COLUMNS.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            moveTaskToAdjacentColumn(task, 1);
                          }}
                        >
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    )}
                  </motion.div>
                ))}
                </AnimatePresence>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
