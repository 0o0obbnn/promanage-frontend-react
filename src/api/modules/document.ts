/**
 * 文档管理 API
 */
import { get, post, put, del } from '../request'
import type {
  Document,
  DocumentQueryParams,
  DocumentVersion,
  DocumentFolder,
  DocumentComment,
  DocumentStats,
  CreateDocumentRequest,
  UpdateDocumentRequest
} from '@/types/document'
import type { PageResult } from '@/types/global'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isDocumentVersion(value: unknown): value is DocumentVersion {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    typeof value.documentId === 'number' &&
    typeof value.version === 'string'
  )
}

function normalizeDocumentVersions(payload: unknown): DocumentVersion[] {
  if (Array.isArray(payload)) {
    return payload.filter(isDocumentVersion)
  }

  if (!isRecord(payload)) {
    return []
  }

  const data = payload.data
  if (Array.isArray(data)) {
    return data.filter(isDocumentVersion)
  }

  if (!isRecord(data)) {
    return []
  }

  const list = data.records || data.data || data.list
  if (Array.isArray(list)) {
    return list.filter(isDocumentVersion)
  }

  return []
}

/**
 * 获取文档列表
 *
 * 注意：文档端点暂以 `data` 而非 `list` 作为分页数组键返回（M2 契约偏差，
 * 待后端对齐）。此处做归一化 data→list，使前端统一消费 PageResult。
 */
export async function getDocumentList(params: DocumentQueryParams) {
  const raw = await get<PageResult<Document> & { data?: unknown }>('/api/v1/documents', { params })
  // 后端用 data 数组时，归一化为 list
  if (!('list' in raw) && 'data' in raw && Array.isArray(raw.data)) {
    const { data, ...rest } = raw
    return { ...rest, list: data }
  }
  return raw
}

/**
 * 创建文档
 */
export function createDocument(projectId: number, data: CreateDocumentRequest) {
  return post<Document>(`/api/v1/projects/${projectId}/documents`, data)
}

/**
 * 获取文档详情
 */
export function getDocumentDetail(id: number) {
  return get<unknown>(`/api/v1/documents/${id}`).then((raw) => normalizeDocumentDetail(raw))
}

/**
 * 后端 DocumentDetailResponse 为 snake_case 且字段名与前端 Document 类型错位
 * （title/type/content_type/created_at/content），统一映射为前端消费形态。
 */
function normalizeDocumentDetail(raw: unknown): Document {
  const d = (raw ?? {}) as Record<string, unknown>
  const rawType = (d.type ?? d.file_type) as Document['fileType'] | undefined
  const name = ((d.name as string) ?? (d.title as string) ?? '')
  const isMd = rawType === 'MD' || name.toLowerCase().endsWith('.md')
  const normalized: Document = {
    ...(d as unknown as Document),
    name,
    fileType: rawType ?? (isMd ? 'MD' : undefined),
    contentType: (d.content_type as Document['contentType']) ?? (isMd ? 'markdown' : undefined),
    createdAt: (d.created_at ?? d.createdAt) as string,
  }
  // markdown 正文在 content 列，前端详情/编辑器读 description
  if (!normalized.description && typeof d.content === 'string' && d.content) {
    normalized.description = d.content
  }
  return normalized
}

/**
 * 更新文档
 */
export function updateDocument(id: number, data: UpdateDocumentRequest) {
  return put<Document>(`/api/v1/documents/${id}`, data)
}

/**
 * 删除文档
 */
export function deleteDocument(id: number) {
  return del(`/api/v1/documents/${id}`)
}

/**
 * 上传文档
 */
export function uploadDocument(formData: FormData) {
  return post<Document>('/api/v1/documents/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    timeout: 300000 // 5分钟超时
  })
}

/**
 * 下载文档
 */
export function downloadDocument(id: number) {
  return get<Blob>(`/api/v1/documents/${id}/download`, {
    responseType: 'blob'
  })
}

/**
 * 批量删除文档
 */
export function batchDeleteDocuments(ids: number[]) {
  return post('/api/v1/documents/batch-delete', { ids })
}

/**
 * 更新文档信息
 */
export function updateDocumentInfo(id: number, data: Partial<Document>) {
  return put<Document>(`/api/v1/documents/${id}`, data)
}

/**
 * 更新文档标签
 */
export function updateDocumentTags(id: number, tags: string[]) {
  return put<Document>(`/api/v1/documents/${id}/tags`, { tags })
}

/**
 * 获取文档版本历史
 */
export function getDocumentVersions(id: number) {
  return get<unknown>(`/api/v1/documents/${id}/versions`).then(normalizeDocumentVersions)
}

/**
 * 上传文档新版本
 */
export function uploadDocumentVersion(id: number, formData: FormData) {
  return post<DocumentVersion>(`/api/v1/documents/${id}/versions`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    timeout: 300000
  })
}

/**
 * 回滚到指定版本
 */
export function rollbackToVersion(documentId: number, versionId: number) {
  return post<Document>(`/api/v1/documents/${documentId}/versions/${versionId}/rollback`)
}

/**
 * 获取文档评论
 */
export function getDocumentComments(id: number) {
  return get<DocumentComment[]>(`/api/v1/documents/${id}/comments`)
}

/**
 * 添加文档评论
 */
export function addDocumentComment(id: number, data: { content: string; parentId?: number }) {
  return post<DocumentComment>(`/api/v1/documents/${id}/comments`, data)
}

/**
 * 删除文档评论
 */
export function deleteDocumentComment(documentId: number, commentId: number) {
  return del(`/api/v1/documents/${documentId}/comments/${commentId}`)
}

/**
 * 新增批注建议（SUGGESTION 类型评论）
 */
export function addAnnotationComment(
  documentId: number,
  data: {
    content?: string
    commentType: 'SUGGESTION'
    originalText: string
    suggestedText: string
    annotationAnchor?: string
  }
) {
  return post(`/api/v1/documents/${documentId}/comments`, data)
}

/**
 * 采纳批注建议 — 自动将文档中 originalText 替换为 suggestedText 并创建新版本
 */
export function acceptAnnotation(commentId: number) {
  return post(`/api/v1/comments/${commentId}/accept`)
}

/**
 * 撤销采纳批注 — 还原文档内容并将批注状态重置为 PENDING
 */
export function undoAcceptAnnotation(commentId: number) {
  return post(`/api/v1/comments/${commentId}/undo-accept`)
}


/**
 * 获取文件夹树
 */
export function getFolderTree(projectId?: number) {
  return get<DocumentFolder[]>('/api/v1/documents/folders/tree', { params: { projectId } })
}

/**
 * 创建文件夹
 */
export function createFolder(data: { name: string; parentId?: number; projectId: number }) {
  return post<DocumentFolder>('/api/v1/documents/folders', data)
}

/**
 * 更新文件夹
 */
export function updateFolder(id: number, data: { name: string }) {
  return put<DocumentFolder>(`/api/v1/documents/folders/${id}`, data)
}

/**
 * 删除文件夹
 */
export function deleteFolder(id: number) {
  return del(`/api/v1/documents/folders/${id}`)
}

/**
 * 移动文档到文件夹
 */
export function moveDocument(id: number, folderId?: number) {
  return put(`/api/v1/documents/${id}/move`, { folderId })
}

/**
 * 获取文档统计信息
 */
export function getDocumentStats(projectId?: number) {
  return get<DocumentStats>('/api/v1/documents/stats', { params: { projectId } })
}

/**
 * 获取标签列表
 */
export function getTagList(projectId?: number) {
  return get<string[]>('/api/v1/documents/tags', { params: { projectId } })
}

/**
 * 分享文档（生成分享链接）
 */
export function shareDocument(id: number, data: { expireAt?: string; password?: string }) {
  return post<{ shareUrl: string; shareCode: string }>(`/api/v1/documents/${id}/share`, data)
}

/**
 * 复制文档
 */
export function copyDocument(id: number, data: { projectId?: number; folderId?: number }) {
  return post<Document>(`/api/v1/documents/${id}/copy`, data)
}

interface VersionDiffApiResponse {
  documentId?: number
  document_id?: number
  fromVersion?: DocumentVersion
  from_version?: DocumentVersion
  toVersion?: DocumentVersion
  to_version?: DocumentVersion
  fromContent?: string
  from_content?: string
  toContent?: string
  to_content?: string
  changes?: unknown[]
  summary?: unknown
  data?: VersionDiffApiResponse
}

export function diffDocumentVersions(id: number, from: string, to: string) {
  return get<VersionDiffApiResponse>(`/api/v1/documents/${id}/versions/diff`, { params: { from, to } }).then(res => {
    const data = res?.data || res || {}
    return {
      documentId: Number(data.documentId || data.document_id || id),
      fromVersion: data.fromVersion || data.from_version,
      toVersion: data.toVersion || data.to_version,
      fromContent: String(data.from_content || data.fromContent || ''),
      toContent: String(data.to_content || data.toContent || ''),
      changes: data.changes || [],
      summary: data.summary
    }
  })
}

// ── 文档关系链（REFERENCES / DERIVED_FROM / RELATED）──

export interface DocumentRelationUserSummary {
  id: number
  username: string
  displayName: string
  avatar?: string
}

export interface DocumentRelationItem {
  /** 显式关联才有 id；标签推荐项无 id */
  id?: number
  targetDocument: {
    id: number
    title: string
    slug?: string
    summary?: string
    type?: string
    status?: string
    projectId?: number
  }
  /** REFERENCES / DERIVED_FROM / RELATED（推荐项固定 RELATED） */
  relationType: string
  description?: string
  createdBy?: DocumentRelationUserSummary
  createdAt?: string
  recommendationReason?: {
    algorithm?: string
    matchedSignals?: string[]
    confidenceScore?: number
  }
}

export type DocumentRelationType = 'REFERENCES' | 'DERIVED_FROM' | 'RELATED'

export function getDocumentRelations(documentId: number, limit = 10) {
  return get<DocumentRelationItem[]>(`/api/v1/documents/${documentId}/relations`, { params: { limit } })
}

export function createDocumentRelation(
  documentId: number,
  data: { targetDocumentId: number; relationType: DocumentRelationType; description?: string },
) {
  return post<DocumentRelationItem>(`/api/v1/documents/${documentId}/relations`, data)
}

export function deleteDocumentRelation(documentId: number, relationId: number) {
  return del<void>(`/api/v1/documents/${documentId}/relations/${relationId}`)
}
