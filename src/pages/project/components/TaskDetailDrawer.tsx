import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, CheckSquare, Plus, MessageSquare, Send, Trash2, Link2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { AuthImage } from '@/components/common/AuthImage';
import { Can } from '@/components/common/Can';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { uploadDocument } from '@/api/modules/document';
import { useProjectMembers } from '@/hooks/useProject';
import {
  useTaskDetail,
  useTaskComments,
  useSubTasks,
  useUpdateTaskMutation,
  useUpdateTaskStatusMutation,
  useUpdateTaskProgressMutation,
  useCreateSubTaskMutation,
  useToggleSubTaskMutation,
  useDeleteSubTaskMutation,
  useAddCommentMutation,
} from '@/hooks/useTask';
import { TaskStatus, TaskPriority } from '@/types/task';
import type { Task } from '@/types/task';
import { TaskTimePanel } from './TaskTimePanel';

/** select 字符串值 → 枚举;非法值回落到首项。无断言,靠 includes 窄化。 */
function pickEnum<T extends string>(value: string, valid: readonly T[]): T {
  for (const v of valid) {
    if (v === value) return v;
  }
  const fallback = valid[0];
  if (fallback === undefined) {
    throw new Error(`pickEnum: candidate list is empty, cannot map value "${value}"`);
  }
  return fallback;
}
const TASK_STATUS_VALUES: readonly TaskStatus[] = Object.values(TaskStatus);
const TASK_PRIORITY_VALUES: readonly TaskPriority[] = Object.values(TaskPriority);

interface TaskDetailDrawerProps {
  open: boolean;
  onClose: () => void;
  task: Task;
  onUpdateStatus?: (status: TaskStatus) => void;
  onUpdatePriority?: (priority: TaskPriority) => void;
  onSelectTask?: (id: number) => void;
}

function parseMarkdownDescription(text: string, onImageClick: (url: string) => void, placeholder = '') {
  if (!text) return placeholder;

  const regex = /(!?\[[^\]]*\]\([^)]+\))/g;
  const parts = text.split(regex);

  return parts.map((part, index) => {
    if (part.startsWith('![')) {
      const match = part.match(/!\[(.*?)\]\((.*?)\)/);
      if (match) {
        const alt = match[1];
        const url = match[2];
        if (!url) return null;
        return (
          <div key={index} className="my-2 select-none">
            <AuthImage
              src={url}
              alt={alt}
              className="max-w-md max-h-60 rounded-lg border border-zinc-800 hover:border-zinc-700 cursor-zoom-in transition-all object-cover"
              onClick={() => onImageClick(url)}
            />
          </div>
        );
      }
    }
    if (part.startsWith('[')) {
      const match = part.match(/\[(.*?)\]\((.*?)\)/);
      if (match) {
        const linkText = match[1];
        const url = match[2];
        if (!url) return null;

        if (url.includes('/api/v1/documents/files/')) {
          return (
            <span key={index} className="inline-flex items-center gap-1.5 mx-1 select-none">
              <AuthImage
                src={url}
                alt={linkText}
                className="w-8 h-8 rounded border border-zinc-800 hover:border-zinc-700 cursor-zoom-in object-cover inline-block align-middle"
                onClick={() => onImageClick(url)}
              />
              <span
                onClick={() => onImageClick(url)}
                className="text-xs text-indigo-400 hover:text-indigo-300 underline cursor-pointer inline-block align-middle ml-1"
              >
                {linkText}
              </span>
            </span>
          );
        }

        return (
          <a
            key={index}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-400 hover:text-indigo-300 hover:underline mx-1"
          >
            {linkText}
          </a>
        );
      }
    }

    return <span key={index}>{part}</span>;
  });
}

export const TaskDetailDrawer: React.FC<TaskDetailDrawerProps> = ({
  open,
  onClose,
  task,
  onUpdateStatus,
  onUpdatePriority,
  onSelectTask,
}) => {
  const { t } = useTranslation();
  const STATUS_LABELS: Record<TaskStatus, string> = {
    [TaskStatus.TODO]: t('views.project.taskDrawer.statusTodo'),
    [TaskStatus.IN_PROGRESS]: t('views.project.taskDrawer.statusInProgress'),
    [TaskStatus.TESTING]: t('views.project.taskDrawer.statusTesting'),
    [TaskStatus.DONE]: t('views.project.taskDrawer.statusDone'),
    [TaskStatus.CANCELLED]: t('views.project.taskDrawer.statusCancelled'),
    [TaskStatus.BLOCKED]: t('views.project.taskDrawer.statusBlocked'),
    [TaskStatus.CLOSED]: t('views.project.taskDrawer.statusClosed'),
  };
  const PRIORITY_LABELS: Record<TaskPriority, string> = {
    [TaskPriority.LOW]: t('views.project.taskDrawer.priorityLow'),
    [TaskPriority.MEDIUM]: t('views.project.taskDrawer.priorityMedium'),
    [TaskPriority.HIGH]: t('views.project.taskDrawer.priorityHigh'),
    [TaskPriority.URGENT]: t('views.project.taskDrawer.priorityUrgent'),
  };
  // Live queries
  const { data: freshTask } = useTaskDetail(task.id);
  const currentTask = freshTask || task;

  const { data: comments = [], isLoading: isCommentsLoading } = useTaskComments(task.id);
  const { data: subtasks = [], isLoading: isSubtasksLoading } = useSubTasks(task.id);

  // Project members
  const { data: membersPage } = useProjectMembers(currentTask.projectId);
  const members = membersPage?.list || [];

  // Mutations
  const updateTaskMutation = useUpdateTaskMutation(currentTask.id);
  const updateProgressMutation = useUpdateTaskProgressMutation(currentTask.id);
  const updateTaskStatusMutation = useUpdateTaskStatusMutation(currentTask.id);
  const createSubTaskMutation = useCreateSubTaskMutation(currentTask.id);
  const toggleSubTaskMutation = useToggleSubTaskMutation(currentTask.id);
  const deleteSubTaskMutation = useDeleteSubTaskMutation(currentTask.id);
  const addCommentMutation = useAddCommentMutation(currentTask.id);

  // Local state
  const [commentContent, setCommentContent] = useState('');
  const [commentScreenshots, setCommentScreenshots] = useState<string[]>([]);
  const [newSubTaskTitle, setNewSubTaskTitle] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [editedDescription, setEditedDescription] = useState(currentTask.description || '');
  const [isUploading, setIsUploading] = useState(false);

  // Sync edited description when task details change
  useEffect(() => {
    setEditedDescription(currentTask.description || '');
  }, [currentTask.description]);

  // Keydown ESC handler for Lightbox popup
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setPreviewUrl(null);
      }
    };
    if (previewUrl) {
      window.addEventListener('keydown', handleKeyDown, true);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [previewUrl]);

  // Note: AnimatePresence in the parent JSX handles mount/unmount animation.
  // The `open` prop gates rendering below via the conditional in the return.

  // Description save
  const handleSaveDescription = async () => {
    try {
      await updateTaskMutation.mutateAsync({ description: editedDescription });
      setIsEditingDescription(false);
      toast.success(t('toast.project.descriptionUpdated'));
    } catch {
      toast.error(t('toast.project.descriptionUpdateFailed'));
    }
  };

  // Status updates
  const handleStatusChange = async (newStatus: TaskStatus) => {
    try {
      await updateTaskStatusMutation.mutateAsync(newStatus);
      if (onUpdateStatus) onUpdateStatus(newStatus);
      toast.success(t('toast.project.statusUpdated', { label: STATUS_LABELS[newStatus] }));
    } catch {
      toast.error(t('toast.project.statusUpdateFailed'));
    }
  };

  // Priority updates
  const handlePriorityChange = async (newPriority: TaskPriority) => {
    try {
      await updateTaskMutation.mutateAsync({ priority: newPriority });
      if (onUpdatePriority) onUpdatePriority(newPriority);
      toast.success(t('toast.project.priorityUpdated', { label: PRIORITY_LABELS[newPriority] }));
    } catch {
      toast.error(t('toast.project.priorityUpdateFailed'));
    }
  };

  // Assignee updates
  const handleAssigneeChange = async (assigneeIdVal: string) => {
    const parsedId = assigneeIdVal ? Number(assigneeIdVal) : undefined;
    try {
      await updateTaskMutation.mutateAsync({ assigneeId: parsedId });
      toast.success(t('toast.project.assigneeUpdated'));
    } catch {
      toast.error(t('toast.project.assigneeUpdateFailed'));
    }
  };

  // Dates & hours updates
  const handleDateChange = async (field: 'startDate' | 'dueDate', val: string) => {
    try {
      await updateTaskMutation.mutateAsync({ [field]: val || undefined });
      toast.success(t('toast.project.timeParamsUpdated'));
    } catch {
      toast.error(t('toast.project.timeUpdateFailed'));
    }
  };

  const handleHoursChange = async (field: 'estimatedHours' | 'actualHours', val: string) => {
    const numVal = val ? Number(val) : undefined;
    try {
      await updateTaskMutation.mutateAsync({ [field]: numVal });
      toast.success(t('toast.project.hoursUpdated'));
    } catch {
      toast.error(t('toast.project.hoursUpdateFailed'));
    }
  };

  // Subtasks/Checklist handlers
  const handleAddSubTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubTaskTitle.trim()) return;
    try {
      await createSubTaskMutation.mutateAsync({ title: newSubTaskTitle.trim() });
      setNewSubTaskTitle('');
      toast.success(t('toast.project.subtaskAdded'));
    } catch {
      toast.error(t('toast.project.subtaskAddFailed'));
    }
  };

  const handleToggleSubTask = async (subtaskId: number, completed: boolean) => {
    try {
      await toggleSubTaskMutation.mutateAsync({ id: subtaskId, completed });
      toast.success(completed ? t('toast.project.subtaskCompleted') : t('toast.project.subtaskReset'));
    } catch {
      toast.error(t('toast.project.subtaskStatusUpdateFailed'));
    }
  };

  const handleDeleteSubTask = async (subtaskId: number) => {
    try {
      await deleteSubTaskMutation.mutateAsync(subtaskId);
      toast.success(t('toast.project.subtaskDeleted'));
    } catch {
      toast.error(t('toast.project.subtaskDeleteFailed'));
    }
  };

  // File Upload helper
  const handleUploadFile = async (file: File): Promise<string> => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('projectId', String(currentTask.projectId));
      formData.append('title', file.name || 'screenshot.png');
      formData.append('description', t('views.project.taskDrawer.collaborationImageDesc'));

      const res = await uploadDocument(formData);
      return res.url;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : t('toast.project.unknownError');
      toast.error(t('toast.project.fileUploadFailed', { error: errMsg }));
      throw err;
    } finally {
      setIsUploading(false);
    }
  };

  // Comments Paste screenshot handler
  const handlePasteComment = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item && item.type.indexOf('image') !== -1) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          const toastId = toast.loading(t('toast.project.uploadingScreenshot'));
          try {
            const url = await handleUploadFile(file);
            setCommentScreenshots(prev => [...prev, url]);
            toast.success(t('toast.project.screenshotPasted'), { id: toastId });
          } catch {
            toast.error(t('toast.project.screenshotUploadFailed'), { id: toastId });
          }
        }
      }
    }
  };

  // Send Comment
  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentContent.trim() && commentScreenshots.length === 0) return;

    try {
      let finalContent = commentContent.trim();
      if (commentScreenshots.length > 0) {
        const screenshotMarkdown = commentScreenshots.map(url => `\n![${t('views.project.taskDrawer.verifyScreenshot')}](${url})`).join('');
        finalContent = finalContent ? `${finalContent}${screenshotMarkdown}` : screenshotMarkdown.trim();
      }

      await addCommentMutation.mutateAsync({ content: finalContent });
      setCommentContent('');
      setCommentScreenshots([]);
      toast.success(t('toast.project.commentPublished'));
    } catch {
      toast.error(t('toast.project.commentPublishFailed'));
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
      {/* Backdrop */}
      <motion.div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      />

      {/* Drawer Container */}
      <motion.div
        className="fixed inset-y-0 right-0 w-full md:w-[650px] bg-zinc-950 border-l border-zinc-800 shadow-2xl z-50 flex flex-col"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'tween', duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Header */}
        <div className="p-5 border-b border-zinc-850 flex items-center justify-between bg-zinc-900/40">
          <div>
            <span className="font-mono text-xs font-bold text-zinc-550 mr-1.5">TASK #{currentTask.id}</span>
            <h3 className="text-base font-bold text-zinc-100 inline-block">{t('views.project.taskDrawer.taskDetailTitle')}</h3>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="text-zinc-400 hover:text-zinc-200 h-8 w-8 p-0 rounded-full">
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Scrollable details */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Title block */}
          <div className="space-y-1">
            <Label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">{t('views.project.taskDrawer.taskTitleLabel')}</Label>
            <div className="text-lg font-bold text-zinc-200">{currentTask.title}</div>
          </div>

          {/* Description Block */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">{t('views.project.taskDrawer.descriptionLabel')}</Label>
              <Can permission="task:update">
                {!isEditingDescription ? (
                  <button
                    onClick={() => setIsEditingDescription(true)}
                    className="text-xs text-indigo-400 hover:text-indigo-300 hover:underline"
                  >
                    {t('views.project.taskDrawer.editDescription')}
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={handleSaveDescription}
                      disabled={updateTaskMutation.isPending}
                      className="text-xs text-emerald-400 hover:text-emerald-300 font-bold"
                    >
                      {t('views.project.taskDrawer.saveButton')}
                    </button>
                    <button
                      onClick={() => {
                        setEditedDescription(currentTask.description || '');
                        setIsEditingDescription(false);
                      }}
                      className="text-xs text-zinc-400 hover:text-zinc-400"
                    >
                      {t('views.project.taskDrawer.cancelButton')}
                    </button>
                  </div>
                )}
              </Can>
            </div>

            {isEditingDescription ? (
              <textarea
                value={editedDescription}
                onChange={(e) => setEditedDescription(e.target.value)}
                className="w-full min-h-[100px] bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm focus:border-indigo-500 focus:outline-none text-zinc-200"
                placeholder={t('views.project.taskDrawer.descriptionPlaceholder')}
              />
            ) : (
              <div className="text-sm text-zinc-300 bg-zinc-900/30 border border-zinc-850 rounded-lg p-4 min-h-16 whitespace-pre-wrap">
                {currentTask.description || <span className="text-zinc-400 italic">{t('views.project.taskDrawer.noDescription')}</span>}
              </div>
            )}
          </div>

          {/* Attributes Grid */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 pt-2 border-t border-zinc-850/60">
            <div>
              <Label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">{t('views.project.taskDrawer.statusLabel')}</Label>
              <Can
                permission="task:update"
                fallback={
                  <span className="mt-1.5 block w-full px-3 py-2 text-xs text-zinc-300">
                    {STATUS_LABELS[currentTask.status] || currentTask.status}
                  </span>
                }
              >
                <select
                  value={currentTask.status}
                  onChange={(e) => handleStatusChange(pickEnum(e.target.value, TASK_STATUS_VALUES))}
                  className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none cursor-pointer"
                >
                  {Object.values(TaskStatus).map(s => (
                    <option key={s} value={s}>{STATUS_LABELS[s] || s}</option>
                  ))}
                </select>
              </Can>
            </div>

            <div>
              <Label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">{t('views.project.taskDrawer.priorityLevelLabel')}</Label>
              <select
                value={currentTask.priority}
                onChange={(e) => handlePriorityChange(pickEnum(e.target.value, TASK_PRIORITY_VALUES))}
                className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none cursor-pointer"
              >
                {Object.values(TaskPriority).map(p => (
                  <option key={p} value={p}>{PRIORITY_LABELS[p] || p}</option>
                ))}
              </select>
            </div>

            <div>
              <Label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">{t('views.project.taskDrawer.assigneeLabel')}</Label>
              <select
                value={currentTask.assigneeId || ''}
                onChange={(e) => handleAssigneeChange(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none cursor-pointer"
              >
                <option value="">{t('views.project.taskDrawer.unassigned')}</option>
                {members.map(m => (
                  <option key={m.userId} value={m.userId}>{m.realName || m.username}</option>
                ))}
              </select>
            </div>

            <div>
              <Label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">{t('views.project.taskDrawer.progressLabel')}</Label>
              <select
                value={currentTask.progress}
                onChange={(e) => updateProgressMutation.mutate(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none cursor-pointer"
              >
                {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(val => (
                  <option key={val} value={val}>{val}%</option>
                ))}
              </select>
            </div>

            <div>
              <Label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">{t('views.project.taskDrawer.startDateLabel')}</Label>
              <input
                type="date"
                value={currentTask.startDate ? currentTask.startDate.substring(0, 10) : ''}
                onChange={(e) => handleDateChange('startDate', e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <Label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">{t('views.project.taskDrawer.dueDateLabel')}</Label>
              <input
                type="date"
                value={currentTask.dueDate ? currentTask.dueDate.substring(0, 10) : ''}
                onChange={(e) => handleDateChange('dueDate', e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <Label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">{t('views.project.taskDrawer.estimatedHoursLabel')}</Label>
              <Input
                type="number"
                value={currentTask.estimatedHours !== undefined ? currentTask.estimatedHours : ''}
                onChange={(e) => handleHoursChange('estimatedHours', e.target.value)}
                className="mt-1.5 bg-zinc-900 border-zinc-800 text-xs h-9"
                placeholder={t('views.project.taskDrawer.estimatedHoursPlaceholder')}
              />
            </div>

            <div>
              <Label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">{t('views.project.taskDrawer.actualHoursLabel')}</Label>
              <Input
                type="number"
                value={currentTask.actualHours !== undefined ? currentTask.actualHours : ''}
                onChange={(e) => handleHoursChange('actualHours', e.target.value)}
                className="mt-1.5 bg-zinc-900 border-zinc-800 text-xs h-9"
                placeholder={t('views.project.taskDrawer.actualHoursPlaceholder')}
              />
            </div>
          </div>

          {/* Checklist / Subtasks Section */}
          <div className="border-t border-zinc-850/60 pt-6">
            <Label className="text-sm font-bold text-zinc-300 flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-indigo-400" />
              {t('views.project.taskDrawer.checklistTitle')}
            </Label>
            <div className="space-y-3 mt-3">
              {isSubtasksLoading ? (
                <p className="text-xs text-zinc-400">{t('views.project.taskDrawer.loadingChecklist')}</p>
              ) : subtasks.length === 0 ? (
                <p className="text-xs text-zinc-650 italic">{t('views.project.taskDrawer.emptyChecklist')}</p>
              ) : (
                <div className="space-y-2.5 max-h-[200px] overflow-y-auto pr-1">
                  {subtasks.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-2 bg-zinc-900/10 border border-zinc-850 hover:border-zinc-805 rounded-lg transition-colors group">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={item.completed}
                          onChange={(e) => handleToggleSubTask(item.id, e.target.checked)}
                          className="rounded border-zinc-800 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                        />
                        <span className={`text-sm ${item.completed ? 'text-zinc-400 line-through' : 'text-zinc-300'}`}>
                          {item.title}
                        </span>
                      </div>
                      <Can permission="task:delete">
                        <button
                          type="button"
                          onClick={() => handleDeleteSubTask(item.id)}
                          className="text-zinc-400 hover:text-rose-400 transition-colors p-1 opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </Can>
                    </div>
                  ))}
                </div>
              )}

              {/* Add Subtask Form */}
              <form onSubmit={handleAddSubTask} className="flex gap-2 mt-2">
                <Input
                  placeholder={t('views.project.taskDrawer.addSubtaskPlaceholder')}
                  value={newSubTaskTitle}
                  onChange={(e) => setNewSubTaskTitle(e.target.value)}
                  className="bg-zinc-900/40 border-zinc-800 text-xs h-9"
                  disabled={createSubTaskMutation.isPending}
                />
                <Button type="submit" size="sm" className="h-9 px-4" disabled={createSubTaskMutation.isPending}>
                  <Plus className="w-4 h-4 mr-0.5" />
                  {t('views.project.taskDrawer.addButton')}
                </Button>
              </form>
            </div>
          </div>

          {/* Time Tracking Section */}
          <div className="border-t border-zinc-850/60 pt-6">
            <TaskTimePanel taskId={currentTask.id} />
          </div>

          {/* Relationships Section */}
          {currentTask.dependencies && currentTask.dependencies.length > 0 && (
            <div className="border-t border-zinc-850/60 pt-6">
              <Label className="text-sm font-bold text-zinc-300 flex items-center gap-2">
                <Link2 className="w-4 h-4 text-indigo-400" />
                {t('views.project.taskDrawer.dependenciesTitle')}
              </Label>
              <div className="flex flex-wrap gap-2 mt-3">
                {currentTask.dependencies.map((dep) => (
                  <button
                    key={dep.id}
                    type="button"
                    onClick={() => onSelectTask?.(dep.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900/40 hover:bg-zinc-900 border border-zinc-850 hover:border-zinc-800 rounded-lg text-xs text-zinc-300 hover:text-zinc-100 transition-all font-mono group cursor-pointer"
                  >
                    <span className="text-indigo-400 font-bold group-hover:text-indigo-300">#{dep.id}</span>
                    <span className="max-w-[150px] truncate">{dep.title}</span>
                    <span className="px-1.5 py-0.2 bg-zinc-850 rounded text-[9px] text-zinc-400 group-hover:text-zinc-400">
                      {STATUS_LABELS[dep.status] || dep.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Comments Section */}
          <div className="border-t border-zinc-850/60 pt-6">
            <Label className="text-sm font-bold text-zinc-300 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-indigo-400" />
              {t('views.project.taskDrawer.commentsTitle')}
            </Label>

            {/* List of comments */}
            <div className="space-y-4 mt-3 mb-4">
              {isCommentsLoading ? (
                <p className="text-xs text-zinc-400">{t('views.project.taskDrawer.loadingComments')}</p>
              ) : comments.length === 0 ? (
                <div className="text-center py-6 text-zinc-400 text-xs border border-dashed border-zinc-850/50 rounded-xl">
                  {t('views.project.taskDrawer.emptyComments')}
                </div>
              ) : (
                <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
                  {comments.map((comm) => (
                    <div key={comm.id} className="flex gap-3 items-start p-3 bg-zinc-900/20 border border-zinc-850 rounded-xl">
                      <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-300 flex items-center justify-center shadow-md">
                        {comm.user?.name ? comm.user.name.substring(0, 1).toUpperCase() : '?'}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-zinc-300">{comm.user?.name || t('views.project.taskDrawer.collaboratorName')}</span>
                          <span className="text-[10px] text-zinc-400">
                            {comm.createdAt ? new Date(comm.createdAt).toLocaleString() : ''}
                          </span>
                        </div>
                        <div className="text-sm text-zinc-300 whitespace-pre-wrap">
                          {parseMarkdownDescription(comm.content, setPreviewUrl, t('views.project.taskDrawer.noDetailDescription'))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Post comment form */}
            <form onSubmit={handleSendComment} className="flex gap-2 items-end mt-4">
              <div className="flex-1 flex flex-col gap-2">
                {/* Image thumbnails preview */}
                {commentScreenshots.length > 0 && (
                  <div className="flex flex-wrap gap-2 p-2 bg-zinc-950/45 border border-zinc-850 rounded-lg">
                    {commentScreenshots.map((url, idx) => (
                      <div key={idx} className="relative group w-16 h-16 rounded-md border border-zinc-800 bg-zinc-900/50 overflow-hidden flex items-center justify-center select-none animate-in fade-in zoom-in-90">
                        <AuthImage
                          src={url}
                          alt={t('views.project.taskDrawer.screenshotPrefix', { idx })}
                          className="w-full h-full object-cover cursor-zoom-in"
                          onClick={() => setPreviewUrl(url)}
                        />
                        <button
                          type="button"
                          onClick={() => setCommentScreenshots(prev => prev.filter((_, i) => i !== idx))}
                          className="absolute -top-1 -right-1 bg-rose-600 hover:bg-rose-500 text-white rounded-full p-0.5 shadow-md transition-all active:scale-90"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <textarea
                  placeholder={t('views.project.taskDrawer.commentPlaceholder')}
                  value={commentContent}
                  onChange={(e) => setCommentContent(e.target.value)}
                  onPaste={handlePasteComment}
                  className="w-full h-16 bg-zinc-950 border border-zinc-850 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-xs p-3 resize-none focus:outline-none text-zinc-200"
                  required={commentScreenshots.length === 0}
                  disabled={addCommentMutation.isPending || isUploading}
                />
              </div>
              <Button
                type="submit"
                disabled={addCommentMutation.isPending || isUploading || (!commentContent.trim() && commentScreenshots.length === 0)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg p-2.5 h-10 w-10 flex items-center justify-center transition-all active:scale-95 duration-150 mb-0.5"
              >
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </div>
        </div>
      </motion.div>

      {/* Lightbox fullscreen overlay */}
      {previewUrl && (
        <div
          className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewUrl(null)}
        >
          <div
            className="relative max-w-5xl max-h-[85vh] bg-zinc-900 border border-zinc-800 p-1.5 rounded-xl flex flex-col shadow-2xl animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewUrl(null)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-zinc-950/80 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="overflow-auto max-h-[80vh] flex items-center justify-center rounded-lg">
              <AuthImage
                src={previewUrl}
                alt={t('views.project.taskDrawer.lightboxAlt')}
                className="max-w-full max-h-full object-contain"
              />
            </div>
            <div className="text-center py-2 text-xs text-zinc-400">
              {t('views.project.taskDrawer.closeHint')}
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </AnimatePresence>
  );
};
