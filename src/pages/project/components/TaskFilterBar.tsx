import React from 'react';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();

  const STATUS_LABELS: Record<TaskStatus, string> = {
    [TaskStatus.TODO]: `${t('views.project.tasks.statusTodo')} (TODO)`,
    [TaskStatus.IN_PROGRESS]: `${t('views.project.tasks.statusInProgress')} (IN_PROGRESS)`,
    [TaskStatus.TESTING]: `${t('views.project.tasks.statusTesting')} (TESTING)`,
    [TaskStatus.DONE]: `${t('views.project.tasks.statusDone')} (DONE)`,
    [TaskStatus.CANCELLED]: `${t('views.project.tasks.statusCancelled')} (CANCELLED)`,
    [TaskStatus.BLOCKED]: `${t('views.project.tasks.statusBlocked')} (BLOCKED)`,
    [TaskStatus.CLOSED]: `${t('views.project.tasks.statusClosed')} (CLOSED)`,
  };

  const PRIORITY_LABELS: Record<TaskPriority, string> = {
    [TaskPriority.LOW]: `${t('views.project.tasks.priorityLowFull')} (LOW)`,
    [TaskPriority.MEDIUM]: `${t('views.project.tasks.priorityMediumFull')} (MEDIUM)`,
    [TaskPriority.HIGH]: `${t('views.project.tasks.priorityHighFull')} (HIGH)`,
    [TaskPriority.URGENT]: `${t('views.project.tasks.priorityUrgent')} (URGENT)`,
  };
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-3 border-b border-zinc-800/60">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <Input
            placeholder={t('views.project.tasks.searchPlaceholder')}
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
          <option value="ALL">{t('views.project.tasks.allStatuses')}</option>
          {Object.values(TaskStatus).map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s] || s}</option>
          ))}
        </select>

        <select
          value={priority}
          onChange={(e) => onPriorityChange(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none cursor-pointer"
        >
          <option value="ALL">{t('views.project.tasks.allPriorities')}</option>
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
