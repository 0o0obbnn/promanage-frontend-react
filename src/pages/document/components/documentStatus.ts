import type { DocumentStatus } from '@/types/document'

/** 中文标签，与列表页状态筛选下拉框保持一致。 */
export const DOCUMENT_STATUS_LABEL: Record<DocumentStatus, string> = {
  DRAFT: '草稿',
  UNDER_REVIEW: '评审中',
  APPROVED: '已通过',
  PUBLISHED: '已发布',
  ARCHIVED: '已归档',
  DEPRECATED: '已弃用',
}

/** 状态顺序，与列表页筛选下拉框一致。 */
export const DOCUMENT_STATUSES: DocumentStatus[] = [
  'DRAFT',
  'UNDER_REVIEW',
  'APPROVED',
  'PUBLISHED',
  'ARCHIVED',
  'DEPRECATED',
]

/** 运行时类型守卫，用于校验来自 <select> 的字符串值。 */
export function isDocumentStatus(value: string): value is DocumentStatus {
  return DOCUMENT_STATUSES.some((s) => s === value)
}
