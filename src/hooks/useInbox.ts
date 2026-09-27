import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { InboxItemSchema, ApprovalItemSchema } from '@/schemas/inbox'
import { toast } from 'sonner'
import * as inboxApi from '@/api/modules/inbox'
import type {
  InboxItem,
  InboxItemQueryParams,
  InboxBatchPayload,
  ApprovalItem,
  ApprovalActionPayload
} from '@/api/modules/inbox'
import type { PageResult } from '@/types/global'

export function useInboxItems(params: InboxItemQueryParams, enabled = true) {
  return useQuery({
    queryKey: ['inbox-items', params],
    queryFn: async (): Promise<PageResult<InboxItem>> => {
      const raw = await inboxApi.getInboxItems(params)
      return {
        ...raw,
        list: z.array(InboxItemSchema).parse(raw.list || [])
      }
    },
    enabled,
    placeholderData: (prev) => prev
  })
}

export function useInboxApprovals(params: { page: number; pageSize: number; riskLevel?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' }, enabled = true) {
  return useQuery({
    queryKey: ['inbox-approvals', params],
    queryFn: async (): Promise<PageResult<ApprovalItem>> => {
      const raw = await inboxApi.getInboxApprovals(params)
      return {
        ...raw,
        list: z.array(ApprovalItemSchema).parse(raw.list || [])
      }
    },
    enabled,
    placeholderData: (prev) => prev
  })
}

export function useApproveInboxItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ approvalId, payload }: { approvalId: number; payload: ApprovalActionPayload }) =>
      inboxApi.approveInboxItem(approvalId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inbox-approvals'] })
      queryClient.invalidateQueries({ queryKey: ['inbox-items'] })
      toast.success('审批已通过')
    }
  })
}

export function useRejectInboxItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ approvalId, payload }: { approvalId: number; payload: ApprovalActionPayload }) =>
      inboxApi.rejectInboxItem(approvalId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inbox-approvals'] })
      queryClient.invalidateQueries({ queryKey: ['inbox-items'] })
      toast.success('审批已被驳回')
    }
  })
}

export function useReassignInboxItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ approvalId, payload }: { approvalId: number; payload: ApprovalActionPayload }) =>
      inboxApi.reassignInboxItem(approvalId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inbox-approvals'] })
      queryClient.invalidateQueries({ queryKey: ['inbox-items'] })
      toast.success('任务已转派')
    }
  })
}

export function useBatchClaimInboxItems() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: InboxBatchPayload) => inboxApi.batchClaimInboxItems(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inbox-items'] })
      toast.success('选中的事项已认领')
    }
  })
}

export function useBatchArchiveInboxItems() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: InboxBatchPayload) => inboxApi.batchArchiveInboxItems(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inbox-items'] })
      toast.success('选中的事项已归档')
    }
  })
}
