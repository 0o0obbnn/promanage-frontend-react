/**
 * 任务工时面板（M4 工时追踪 UI）。
 * 计时器生命周期（开始/暂停/恢复/结束）+ 工时记录列表 + 手动登记。
 * 后端语义：手动登记写入 estimatedHours；actualHours 由计时器 start/end 产出。
 */
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { Timer, Pause, Play, Square, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/stores/useAuthStore'
import { getCurrentUserIdFromToken } from '@/utils/auth'
import {
  useTaskTimeLogs,
  useTaskTotalHours,
  useStartTimeTracking,
  useEndTimeTracking,
  usePauseTimeTracking,
  useResumeTimeTracking,
  useCreateTimeTracking,
  useDeleteTimeTracking,
} from '@/hooks/useTimeTracking'
import type { TaskTimeLog } from '@/api/modules/timeTracking'

const STATUS_LABEL_KEY: Record<number, string> = {
  0: 'views.project.timePanel.statusIdle',
  1: 'views.project.timePanel.statusRunning',
  2: 'views.project.timePanel.statusDone',
  3: 'views.project.timePanel.statusPaused',
}

function formatHours(hours?: number): string {
  if (hours == null) return '-'
  return `${hours.toFixed(1)}h`
}

function elapsedSince(startIso?: string): string {
  if (!startIso) return '-'
  const ms = Date.now() - new Date(startIso).getTime()
  if (!Number.isFinite(ms) || ms < 0) return '-'
  const totalMin = Math.floor(ms / 60000)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

interface TaskTimePanelProps {
  taskId: number
}

export function TaskTimePanel({ taskId }: TaskTimePanelProps) {
  const { t } = useTranslation()
  const userId = useAuthStore((s) => s.userInfo?.id) ?? getCurrentUserIdFromToken()
  const { data: logs = [], isLoading } = useTaskTimeLogs(taskId)
  const { data: totalHours } = useTaskTotalHours(taskId)

  const startMutation = useStartTimeTracking(taskId)
  const endMutation = useEndTimeTracking(taskId)
  const pauseMutation = usePauseTimeTracking(taskId)
  const resumeMutation = useResumeTimeTracking(taskId)
  const createMutation = useCreateTimeTracking(taskId)
  const deleteMutation = useDeleteTimeTracking(taskId)

  const [manualOpen, setManualOpen] = useState(false)
  const [manualDate, setManualDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [manualHours, setManualHours] = useState('')
  const [manualDesc, setManualDesc] = useState('')

  const myRunning = useMemo(
    () => logs.find((l: TaskTimeLog) => l.userId === userId && l.status === 1),
    [logs, userId],
  )
  const myPaused = useMemo(
    () => logs.find((l: TaskTimeLog) => l.userId === userId && l.status === 3),
    [logs, userId],
  )
  const timerBusy = startMutation.isPending || endMutation.isPending || pauseMutation.isPending || resumeMutation.isPending

  const onStart = async () => {
    try {
      await startMutation.mutateAsync(undefined)
      toast.success(t('views.project.timePanel.startedToast'))
    } catch (err) {
      toast.error(t('views.project.timePanel.actionFailed', { error: err instanceof Error ? err.message : String(err) }))
    }
  }

  const onManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const hours = Number(manualHours)
    if (!manualDate || !Number.isFinite(hours) || hours <= 0) {
      toast.error(t('views.project.timePanel.manualInvalid'))
      return
    }
    try {
      await createMutation.mutateAsync({ workDate: manualDate, loggedHours: hours, workDescription: manualDesc.trim() })
      setManualHours('')
      setManualDesc('')
      setManualOpen(false)
      toast.success(t('views.project.timePanel.manualSavedToast'))
    } catch (err) {
      toast.error(t('views.project.timePanel.actionFailed', { error: err instanceof Error ? err.message : String(err) }))
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-450">
          {t('views.project.timePanel.title')}
        </h4>
        <span className="text-xs text-zinc-400">
          {t('views.project.timePanel.total', { hours: formatHours(totalHours) })}
        </span>
      </div>

      {/* 计时器控制 */}
      <div className="flex items-center gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/60 px-3 py-2">
        <Timer size={14} className="text-indigo-400 shrink-0" />
        {myRunning ? (
          <>
            <span className="text-xs text-emerald-400 font-mono">
              {t('views.project.timePanel.running', { elapsed: elapsedSince(myRunning.startTime) })}
            </span>
            <div className="ml-auto flex gap-2">
              <Button
                onClick={() => pauseMutation.mutate(myRunning.id)}
                disabled={timerBusy}
                className="bg-zinc-700 hover:bg-zinc-600 text-white text-xs h-7 px-2 gap-1"
              >
                <Pause size={12} />
                {t('views.project.timePanel.pause')}
              </Button>
              <Button
                onClick={() => endMutation.mutate(myRunning.id)}
                disabled={timerBusy}
                className="bg-red-600 hover:bg-red-500 text-white text-xs h-7 px-2 gap-1"
              >
                <Square size={12} />
                {t('views.project.timePanel.stop')}
              </Button>
            </div>
          </>
        ) : myPaused ? (
          <>
            <span className="text-xs text-amber-400">{t('views.project.timePanel.paused')}</span>
            <div className="ml-auto flex gap-2">
              <Button
                onClick={() => resumeMutation.mutate(myPaused.id)}
                disabled={timerBusy}
                className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs h-7 px-2 gap-1"
              >
                <Play size={12} />
                {t('views.project.timePanel.resume')}
              </Button>
              <Button
                onClick={() => endMutation.mutate(myPaused.id)}
                disabled={timerBusy}
                className="bg-red-600 hover:bg-red-500 text-white text-xs h-7 px-2 gap-1"
              >
                <Square size={12} />
                {t('views.project.timePanel.stop')}
              </Button>
            </div>
          </>
        ) : (
          <>
            <span className="text-xs text-zinc-400">{t('views.project.timePanel.notRunning')}</span>
            <Button
              onClick={() => void onStart()}
              disabled={timerBusy}
              className="ml-auto bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-7 px-2 gap-1"
            >
              <Play size={12} />
              {t('views.project.timePanel.start')}
            </Button>
          </>
        )}
      </div>

      {/* 手动登记 */}
      {manualOpen ? (
        <form onSubmit={onManualSubmit} className="space-y-2 rounded-lg border border-zinc-800/80 bg-zinc-900/60 p-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs text-zinc-400">{t('views.project.timePanel.manualDate')}</Label>
              <Input
                type="date"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="bg-zinc-950 border-zinc-800 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-zinc-400">{t('views.project.timePanel.manualHours')}</Label>
              <Input
                type="number"
                min="0.1"
                step="0.1"
                value={manualHours}
                onChange={(e) => setManualHours(e.target.value)}
                placeholder="1.5"
                className="bg-zinc-950 border-zinc-800 text-xs"
              />
            </div>
          </div>
          <Input
            value={manualDesc}
            onChange={(e) => setManualDesc(e.target.value)}
            placeholder={t('views.project.timePanel.manualDescPlaceholder')}
            className="bg-zinc-950 border-zinc-800 text-xs"
            maxLength={200}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setManualOpen(false)} className="bg-zinc-700 hover:bg-zinc-600 text-white text-xs h-7 px-2">
              {t('views.project.timePanel.manualCancel')}
            </Button>
            <Button type="submit" disabled={createMutation.isPending} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-7 px-2">
              {t('views.project.timePanel.manualSave')}
            </Button>
          </div>
        </form>
      ) : (
        <div>
          <Button
            onClick={() => setManualOpen(true)}
            className="text-xs h-7 px-2 gap-1 bg-transparent border border-zinc-800 text-zinc-300 hover:bg-zinc-900"
          >
            <Plus size={12} />
            {t('views.project.timePanel.manualAdd')}
          </Button>
        </div>
      )}

      {/* 记录列表 */}
      {isLoading ? (
        <p className="text-xs text-zinc-400">{t('views.project.timePanel.loading')}</p>
      ) : logs.length === 0 ? (
        <p className="text-xs text-zinc-400 italic">{t('views.project.timePanel.empty')}</p>
      ) : (
        <div className="space-y-1">
          {logs.map((log: TaskTimeLog) => (
            <div key={log.id} className="flex items-center justify-between py-1.5 border-b border-zinc-800/60 last:border-0">
              <div className="min-w-0">
                <div className="text-xs text-zinc-200 truncate">
                  {log.userRealName || log.username || `#${log.userId}`}
                  <span className="ml-2 text-[10px] text-zinc-400">{t(STATUS_LABEL_KEY[log.status] ?? 'views.project.timePanel.statusIdle')}</span>
                </div>
                <div className="text-[10px] text-zinc-400 truncate">
                  {log.workDate ?? ''}{log.workDescription ? ` · ${log.workDescription}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-mono text-zinc-300">
                  {log.status === 2 ? formatHours(log.actualHours) : formatHours(log.estimatedHours)}
                </span>
                {log.userId === userId && log.status !== 1 && (
                  <Button
                    onClick={() => deleteMutation.mutate(log.id)}
                    disabled={deleteMutation.isPending}
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-zinc-400 hover:text-red-400"
                    aria-label={t('views.project.timePanel.delete')}
                  >
                    <Trash2 size={12} />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
