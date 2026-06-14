import React from 'react';
import { Search, List, Kanban } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { TaskStatus, TaskPriority } from '@/types/task';

interface TaskFilterBarProps {
  keyword: string;
  onKeywordChange: (val: string) => void;
  status: string;
  onStatusChange: (val: string) => void;
  priority: string;
  onPriorityChange: (val: string) => void;
  viewMode: 'list' | 'kanban';
  onViewModeChange: (mode: 'list' | 'kanban') => void;
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: '待办 (TODO)',
  [TaskStatus.IN_PROGRESS]: '进行中 (IN_PROGRESS)',
  [TaskStatus.TESTING]: '测试中 (TESTING)',
  [TaskStatus.DONE]: '已完成 (DONE)',
  [TaskStatus.CANCELLED]: '已取消 (CANCELLED)',
  [TaskStatus.BLOCKED]: '已阻塞 (BLOCKED)',
  [TaskStatus.CLOSED]: '已关闭 (CLOSED)',
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  [TaskPriority.LOW]: '低优先级 (LOW)',
  [TaskPriority.MEDIUM]: '中优先级 (MEDIUM)',
  [TaskPriority.HIGH]: '高优先级 (HIGH)',
  [TaskPriority.URGENT]: '紧急 (URGENT)',
};

export const TaskFilterBar: React.FC<TaskFilterBarProps> = ({
  keyword,
  onKeywordChange,
  status,
  onStatusChange,
  priority,
  onPriorityChange,
  viewMode,
  onViewModeChange,
}) => {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-3 border-b border-zinc-800/60">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
          <Input
            placeholder="搜索任务标题..."
            value={keyword}
            onChange={(e) => onKeywordChange(e.target.value)}
            className="pl-9 bg-zinc-900/40 border-zinc-800 text-sm rounded-lg"
          />
        </div>

        <select
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none cursor-pointer"
        >
          <option value="ALL">所有状态</option>
          {Object.values(TaskStatus).map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s] || s}</option>
          ))}
        </select>

        <select
          value={priority}
          onChange={(e) => onPriorityChange(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none cursor-pointer"
        >
          <option value="ALL">所有优先级</option>
          {Object.values(TaskPriority).map((p) => (
            <option key={p} value={p}>{PRIORITY_LABELS[p] || p}</option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2 bg-zinc-900/50 p-1 border border-zinc-800 rounded-lg">
        <Button
          variant={viewMode === 'list' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => onViewModeChange('list')}
          className={`h-8 w-8 p-0 rounded-md transition-all ${
            viewMode === 'list'
              ? 'bg-zinc-800 text-zinc-100 shadow-sm border border-zinc-700/50'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          variant={viewMode === 'kanban' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => onViewModeChange('kanban')}
          className={`h-8 w-8 p-0 rounded-md transition-all ${
            viewMode === 'kanban'
              ? 'bg-zinc-800 text-zinc-100 shadow-sm border border-zinc-700/50'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Kanban className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};
