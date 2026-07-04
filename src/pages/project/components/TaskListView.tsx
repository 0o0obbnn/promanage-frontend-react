import React from 'react';
import { Settings2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Can } from '@/components/common/Can';
import type { Task } from '@/types/task';
import { TaskStatus, TaskPriority } from '@/types/task';

interface TaskListViewProps {
  tasks: Task[];
  onSelectTask: (id: number) => void;
  onEditTask: (id: number) => void;
  onDeleteTask: (id: number) => void;
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: '待办',
  [TaskStatus.IN_PROGRESS]: '进行中',
  [TaskStatus.TESTING]: '测试中',
  [TaskStatus.DONE]: '已完成',
  [TaskStatus.CANCELLED]: '已取消',
  [TaskStatus.BLOCKED]: '已阻塞',
  [TaskStatus.CLOSED]: '已关闭',
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  [TaskPriority.LOW]: '低',
  [TaskPriority.MEDIUM]: '中',
  [TaskPriority.HIGH]: '高',
  [TaskPriority.URGENT]: '紧急',
};

export const TaskListView: React.FC<TaskListViewProps> = ({
  tasks,
  onSelectTask,
  onEditTask,
  onDeleteTask,
}) => {
  return (
    <div className="bg-zinc-900/20 border border-zinc-850 rounded-xl overflow-hidden shadow-xl">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-zinc-850 bg-zinc-900/40 text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              <th className="py-4 px-4 w-16 text-center">ID</th>
              <th className="py-4 px-3">任务名称</th>
              <th className="py-4 px-3 w-28 text-center">状态</th>
              <th className="py-4 px-3 w-28 text-center">优先级</th>
              <th className="py-4 px-3 w-36">负责人</th>
              <th className="py-4 px-3 w-40">截止日期</th>
              <th className="py-4 px-4 w-44 text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-850 text-sm text-zinc-300">
            {tasks.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-10 text-zinc-400 text-sm">
                  暂无任务数据
                </td>
              </tr>
            ) : (
              tasks.map((task) => (
                <tr
                  key={task.id}
                  onClick={() => onSelectTask(task.id)}
                  className="hover:bg-zinc-900/30 cursor-pointer transition-colors duration-150"
                >
                  <td className="py-3.5 px-4 text-center font-mono text-xs text-zinc-400">
                    #{task.id}
                  </td>
                  <td className="py-3.5 px-3 font-bold text-zinc-200">
                    {task.title}
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                      task.status === TaskStatus.DONE
                        ? 'text-emerald-400 bg-emerald-950/20 border-emerald-800/40'
                        : task.status === TaskStatus.IN_PROGRESS
                        ? 'text-indigo-400 bg-indigo-950/20 border-indigo-800/40'
                        : task.status === TaskStatus.TESTING
                        ? 'text-amber-400 bg-amber-950/20 border-amber-800/40'
                        : task.status === TaskStatus.BLOCKED
                        ? 'text-rose-400 bg-rose-950/20 border-rose-800/40'
                        : 'text-zinc-400 bg-zinc-900 border-zinc-800'
                    }`}>
                      {STATUS_LABELS[task.status] || task.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                      task.priority === TaskPriority.URGENT
                        ? 'text-rose-400 bg-rose-950/20 border-rose-800/40'
                        : task.priority === TaskPriority.HIGH
                        ? 'text-orange-400 bg-orange-950/20 border-orange-800/40'
                        : task.priority === TaskPriority.MEDIUM
                        ? 'text-blue-400 bg-blue-950/20 border-blue-800/40'
                        : 'text-zinc-400 bg-zinc-800/20 border-zinc-700/40'
                    }`}>
                      {PRIORITY_LABELS[task.priority] || task.priority}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-zinc-400">
                    {task.assignee?.name || '未指派'}
                  </td>
                  <td className="py-3.5 px-3 text-xs text-zinc-400 font-mono">
                    {task.dueDate ? task.dueDate.substring(0, 10) : '-'}
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-1.5" onClick={(e) => e.stopPropagation()}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onEditTask(task.id)}
                      className="h-8 px-2.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-md text-xs"
                    >
                      <Settings2 className="w-3.5 h-3.5 mr-1" />
                      管理
                    </Button>
                    <Can permission="task:delete">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onDeleteTask(task.id)}
                        className="h-8 px-2.5 text-rose-400 hover:text-rose-300 hover:bg-rose-950/30 rounded-md text-xs"
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-1" />
                        删除
                      </Button>
                    </Can>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
