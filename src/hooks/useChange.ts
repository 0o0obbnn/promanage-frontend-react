import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { changeApi } from '@/api/modules/change'
import type {
  ChangeRequest,
  ChangeQueryParams,
  ChangeStatistics,
  CreateChangeRequest,
  ApproveChangeRequest
} from '@/types/change'
import {
  ChangeRequestDtoSchema,
  ChangeStatisticsDtoSchema
} from '@/schemas/change'
import {
  adaptChangeRequest,
  adaptChangeStatistics
} from '@/lib/change-adapter'
import { PageResultSchema } from '@/lib/pagination'
import type { PageResult } from '@/types/global'

/**
 * Query key factory for change requests
 */
export const changeKeys = {
  all: ['changes'],
  lists: () => ['changes', 'list'],
  list: (params: ChangeQueryParams | undefined) => ['changes', 'list', params],
  details: () => ['changes', 'detail'],
  detail: (id: number) => ['changes', 'detail', id],
  statistics: () => ['changes', 'statistics'],
}

/**
 * Query hook for change requests list
 */
export function useChangeList(params?: ChangeQueryParams) {
  return useQuery({
    queryKey: changeKeys.list(params),
    queryFn: async (): Promise<PageResult<ChangeRequest>> => {
      const raw = await changeApi.list(params || {})
      const parsed = PageResultSchema(ChangeRequestDtoSchema).parse(raw)
      return {
        list: parsed.list.map(adaptChangeRequest),
        total: parsed.total,
        page: parsed.page,
        pageSize: parsed.pageSize,
        totalPages: parsed.totalPages,
      }
    },
  })
}

/**
 * Query hook for a single change request details
 */
export function useChangeDetail(id: number, enabled = true) {
  return useQuery({
    queryKey: changeKeys.detail(id),
    queryFn: async (): Promise<ChangeRequest> => {
      const raw = await changeApi.detail(id)
      const parsed = ChangeRequestDtoSchema.parse(raw)
      return adaptChangeRequest(parsed)
    },
    enabled: !!id && enabled,
  })
}

/**
 * Query hook for change statistics
 */
export function useChangeStatistics() {
  return useQuery({
    queryKey: changeKeys.statistics(),
    queryFn: async (): Promise<ChangeStatistics> => {
      const raw = await changeApi.statistics()
      const parsed = ChangeStatisticsDtoSchema.parse(raw)
      return adaptChangeStatistics(parsed)
    },
  })
}

/**
 * Mutation hook to create a change request
 */
export function useCreateChange() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateChangeRequest) => {
      const raw = await changeApi.create(data)
      const parsed = ChangeRequestDtoSchema.parse(raw)
      return adaptChangeRequest(parsed)
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: changeKeys.lists() })
      queryClient.invalidateQueries({ queryKey: changeKeys.statistics() })
      if (data.projectId) {
        queryClient.invalidateQueries({ queryKey: ['project', data.projectId] })
      }
      toast.success('变更请求创建成功')
    },
  })
}

/**
 * Mutation hook to approve/reject a change request
 */
export function useApproveChange(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: ApproveChangeRequest) => {
      const raw = await changeApi.approve(id, body)
      const parsed = ChangeRequestDtoSchema.parse(raw)
      return adaptChangeRequest(parsed)
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: changeKeys.lists() })
      queryClient.invalidateQueries({ queryKey: changeKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: changeKeys.statistics() })
      if (data.projectId) {
        queryClient.invalidateQueries({ queryKey: ['project', data.projectId] })
      }
      toast.success(data.status === 'APPROVED' ? '变更审批已通过' : '变更审批已驳回')
    },
  })
}

/**
 * Mutation hook to start implementation of a change request
 */
export function useImplementChange(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const raw = await changeApi.implement(id)
      const parsed = ChangeRequestDtoSchema.parse(raw)
      return adaptChangeRequest(parsed)
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: changeKeys.lists() })
      queryClient.invalidateQueries({ queryKey: changeKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: changeKeys.statistics() })
      if (data.projectId) {
        queryClient.invalidateQueries({ queryKey: ['project', data.projectId] })
      }
      toast.success('变更已开始实施')
    },
  })
}

/**
 * Mutation hook to complete implementation of a change request
 */
export function useCompleteChange(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const raw = await changeApi.complete(id)
      const parsed = ChangeRequestDtoSchema.parse(raw)
      return adaptChangeRequest(parsed)
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: changeKeys.lists() })
      queryClient.invalidateQueries({ queryKey: changeKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: changeKeys.statistics() })
      if (data.projectId) {
        queryClient.invalidateQueries({ queryKey: ['project', data.projectId] })
      }
      toast.success('变更实施已完成')
    },
  })
}

/**
 * Mutation hook to submit a change request for review (DRAFT→SUBMITTED)
 */
export function useSubmitChange(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const raw = await changeApi.submit(id)
      const parsed = ChangeRequestDtoSchema.parse(raw)
      return adaptChangeRequest(parsed)
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: changeKeys.lists() })
      queryClient.invalidateQueries({ queryKey: changeKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: changeKeys.statistics() })
      if (data.projectId) {
        queryClient.invalidateQueries({ queryKey: ['project', data.projectId] })
      }
      toast.success('已提交审核')
    },
  })
}

/**
 * Mutation hook to reopen a change request (REJECTED/CLOSED → DRAFT)
 * 后端返回 Result<Void>（无 body），故不解析响应——invalidate detail 让其重新拉取。
 */
export function useReopenChange(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await changeApi.reopen(id)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: changeKeys.lists() })
      queryClient.invalidateQueries({ queryKey: changeKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: changeKeys.statistics() })
      toast.success('变更请求已退回草稿')
    },
  })
}

/**
 * Mutation hook to cancel a change request
 */
export function useCancelChange(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const raw = await changeApi.cancel(id)
      const parsed = ChangeRequestDtoSchema.parse(raw)
      return adaptChangeRequest(parsed)
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: changeKeys.lists() })
      queryClient.invalidateQueries({ queryKey: changeKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: changeKeys.statistics() })
      if (data.projectId) {
        queryClient.invalidateQueries({ queryKey: ['project', data.projectId] })
      }
      toast.success('变更请求已取消')
    },
  })
}
