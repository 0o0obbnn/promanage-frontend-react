/**
 * 工时追踪 hooks：任务工时列表 / 总工时 / 计时生命周期 mutations
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { timeTrackingApi } from '@/api/modules/timeTracking'

export function useTaskTimeLogs(taskId: number) {
  return useQuery({
    queryKey: ['time-tracking', 'task', taskId],
    queryFn: () => timeTrackingApi.listByTask(taskId),
    enabled: !!taskId,
  })
}

export function useTaskTotalHours(taskId: number) {
  return useQuery({
    queryKey: ['time-tracking', 'task', taskId, 'total'],
    queryFn: () => timeTrackingApi.totalHoursByTask(taskId),
    enabled: !!taskId,
  })
}

function useInvalidateTimeTracking(taskId: number) {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ['time-tracking', 'task', taskId] })
  }
}

export function useStartTimeTracking(taskId: number) {
  const invalidate = useInvalidateTimeTracking(taskId)
  return useMutation({
    mutationFn: (workDescription?: string) => timeTrackingApi.start(taskId, workDescription),
    onSuccess: invalidate,
  })
}

export function useEndTimeTracking(taskId: number) {
  const invalidate = useInvalidateTimeTracking(taskId)
  return useMutation({
    mutationFn: (id: number) => timeTrackingApi.end(id),
    onSuccess: invalidate,
  })
}

export function usePauseTimeTracking(taskId: number) {
  const invalidate = useInvalidateTimeTracking(taskId)
  return useMutation({
    mutationFn: (id: number) => timeTrackingApi.pause(id),
    onSuccess: invalidate,
  })
}

export function useResumeTimeTracking(taskId: number) {
  const invalidate = useInvalidateTimeTracking(taskId)
  return useMutation({
    mutationFn: (id: number) => timeTrackingApi.resume(id),
    onSuccess: invalidate,
  })
}

export function useCreateTimeTracking(taskId: number) {
  const invalidate = useInvalidateTimeTracking(taskId)
  return useMutation({
    // 后端语义：create 的 estimatedHours 为登记工时，actualHours 由计时器产出
    mutationFn: (params: { workDate: string; loggedHours: number; workDescription: string }) =>
      timeTrackingApi.create({
        taskId,
        workDate: params.workDate,
        estimatedHours: params.loggedHours,
        workDescription: params.workDescription,
      }),
    onSuccess: invalidate,
  })
}

export function useDeleteTimeTracking(taskId: number) {
  const invalidate = useInvalidateTimeTracking(taskId)
  return useMutation({
    mutationFn: (id: number) => timeTrackingApi.remove(id),
    onSuccess: invalidate,
  })
}
