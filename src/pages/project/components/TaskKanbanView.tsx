import React from 'react';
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

const COLUMNS = [
  { id: TaskStatus.TODO, title: '待办', color: 'border-t-zinc-500/70', bg: 'bg-zinc-500/10' },
  { id: TaskStatus.IN_PROGRESS, title: '进行中', color: 'border-t-indigo-500', bg: 'bg-indigo-500/10' },
  { id: TaskStatus.TESTING, title: '测试中', color: 'border-t-amber-500', bg: 'bg-amber-500/10' },
  { id: TaskStatus.BLOCKED, title: '受阻', color: 'border-t-amber-500', bg: 'bg-amber-500/10' },
  { id: TaskStatus.DONE, title: '已完成', color: 'border-t-emerald-500', bg: 'bg-emerald-500/10' },
  { id: TaskStatus.CANCELLED, title: '已取消', color: 'border-t-zinc-500', bg: 'bg-zinc-500/10' },
  { id: TaskStatus.CLOSED, title: '已关闭', color: 'border-t-slate-500', bg: 'bg-slate-500/10' },
];

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  [TaskPriority.LOW]: '低',
  [TaskPriority.MEDIUM]: '中',
  [TaskPriority.HIGH]: '高',
  [TaskPriority.URGENT]: '紧急',
};

export const TaskKanbanView: React.FC<TaskKanbanViewProps> = ({
  tasks,
  onSelectTask,
  onUpdateTaskStatus,
}) => {
  // Permission: drag-drop 状态变更为写操作,无 task:update 时禁用交互
  const permissions = useAuthStore((s) => s.permissions);
  const userInfo = useAuthStore((s) => s.userInfo);
  const roleCodes = (userInfo?.roles ?? []).map((r) => r.roleCode);
  const canUpdateTask = can(permissions, ['task:update'], true, roleCodes);

  const handleDragStart = (e: React.DragEvent, id: number) => {
    if (!canUpdateTask) return;
    e.dataTransfer.setData('text/plain', String(id));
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
    onUpdateTaskStatus(task.id, COLUMNS[targetIndex].id);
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
                <h4 className="font-bold text-sm text-zinc-300">{col.title}</h4>
              </div>
              <span className="text-xs text-zinc-400 font-mono bg-zinc-900 px-2 py-0.5 rounded-md border border-zinc-800">
                {colTasks.length}
              </span>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto max-h-[70vh] pr-1">
              {colTasks.length === 0 ? (
                <div className="text-center py-12 text-zinc-650 text-xs border border-dashed border-zinc-850/60 rounded-xl">
                  拖拽任务到此处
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
                        {task.dueDate ? task.dueDate.substring(0, 10) : '未指定截止'}
                      </span>
                      <span className="flex items-center gap-1 bg-zinc-950 px-2 py-0.5 rounded-full border border-zinc-850/50">
                        <User className="w-3 h-3 text-zinc-400" />
                        {task.assignee?.name || '未指派'}
                      </span>
                    </div>

                    {/* C4 (WCAG 2.1.1): 键盘可达的移动按钮,替代鼠标拖拽以变更状态 */}
                    {canUpdateTask && (
                      <div className="flex justify-end gap-1 mt-2">
                        <button
                          type="button"
                          className="p-1 rounded hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          aria-label="移到前一状态"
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
                          aria-label="移到后一状态"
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
