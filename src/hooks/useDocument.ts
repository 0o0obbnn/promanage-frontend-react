import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { toast } from 'sonner'
import * as documentApi from '@/api/modules/document'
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
import {
  DocumentDtoSchema,
  DocumentVersionDtoSchema,
  DocumentFolderDtoSchema,
  DocumentStatsDtoSchema,
  CommentDtoSchema,
  type CommentDto
} from '@/schemas/document'
import {
  adaptDocument,
  adaptDocumentVersion,
  adaptDocumentFolder,
  adaptDocumentStats
} from '@/lib/document-adapter'
import type { PageResult } from '@/types/global'

// Validation envelope helper
const PageResultSchema = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    list: z.array(itemSchema).optional(),
    data: z.array(itemSchema).optional(),
    total: z.number(),
    page: z.number().optional().default(1),
    pageSize: z.number().optional().default(10),
    totalPages: z.number().optional().default(1),
  })

/**
 * Query key factory for document center
 */
export const documentKeys = {
  all: ['documents'],
  lists: () => ['documents', 'list'],
  list: (params: DocumentQueryParams | undefined) => ['documents', 'list', params],
  details: () => ['documents', 'detail'],
  detail: (id: number) => ['documents', 'detail', id],
  stats: (projectId?: number) => ['documents', 'stats', projectId],
  tags: (projectId?: number) => ['documents', 'tags', projectId],
  folders: (projectId?: number) => ['documents', 'folders', projectId],
  versions: (id: number) => ['documents', 'versions', id],
  comments: (id: number) => ['documents', 'comments', id],
}

/**
 * Query hook for document list
 */
export function useDocumentList(params?: DocumentQueryParams) {
  return useQuery({
    queryKey: documentKeys.list(params),
    queryFn: async (): Promise<PageResult<Document>> => {
      const raw = await documentApi.getDocumentList(params || { page: 1, pageSize: 10 })
      const parsed = PageResultSchema(DocumentDtoSchema).parse(raw)
      const items = parsed.list ?? parsed.data ?? []
      return {
        list: items.map(adaptDocument),
        total: parsed.total,
        page: parsed.page,
        pageSize: parsed.pageSize,
        totalPages: parsed.totalPages,
      }
    },
  })
}

/**
 * Query hook for a single document details
 */
export function useDocumentDetail(id: number, enabled = true) {
  return useQuery({
    queryKey: documentKeys.detail(id),
    queryFn: async (): Promise<Document> => {
      const raw = await documentApi.getDocumentDetail(id)
      const parsed = DocumentDtoSchema.parse(raw)
      return adaptDocument(parsed)
    },
    enabled: !!id && enabled,
  })
}

/**
 * Query hook for document stats
 */
export function useDocumentStats(projectId?: number) {
  return useQuery({
    queryKey: documentKeys.stats(projectId),
    queryFn: async (): Promise<DocumentStats> => {
      const raw = await documentApi.getDocumentStats(projectId)
      const parsed = DocumentStatsDtoSchema.parse(raw)
      return adaptDocumentStats(parsed)
    },
  })
}

/**
 * Query hook for document tags list
 */
export function useTagList(projectId?: number) {
  return useQuery({
    queryKey: documentKeys.tags(projectId),
    queryFn: async (): Promise<string[]> => {
      const raw = await documentApi.getTagList(projectId)
      return z.array(z.string()).parse(raw)
    },
  })
}

/**
 * Query hook for folder tree
 */
export function useFolderTree(projectId?: number) {
  return useQuery({
    queryKey: documentKeys.folders(projectId),
    queryFn: async (): Promise<DocumentFolder[]> => {
      const raw = await documentApi.getFolderTree(projectId)
      const parsed = z.array(DocumentFolderDtoSchema).parse(raw)
      return parsed.map(adaptDocumentFolder)
    },
  })
}

/**
 * Query hook for document versions list
 */
export function useDocumentVersions(id: number, enabled = true) {
  return useQuery({
    queryKey: documentKeys.versions(id),
    queryFn: async (): Promise<DocumentVersion[]> => {
      const raw = await documentApi.getDocumentVersions(id)
      const parsed = z.array(DocumentVersionDtoSchema).parse(raw)
      return parsed.map(adaptDocumentVersion)
    },
    enabled: !!id && enabled,
  })
}

/**
 * Query hook for document comments list
 */
export function useDocumentComments(id: number, enabled = true) {
  return useQuery({
    queryKey: documentKeys.comments(id),
    queryFn: async (): Promise<DocumentComment[]> => {
      const raw = await documentApi.getDocumentComments(id)
      const parsed = z.array(CommentDtoSchema).parse(raw)
      
      const adaptComment = (item: CommentDto): DocumentComment => {
        const author = item.author ?? {
          id: item.authorId ?? item.author_id ?? item.creatorId ?? item.creator_id ?? 0,
          name: item.authorName ?? item.author_name ?? item.creatorName ?? item.creator_name ?? 'Unknown',
          avatar: item.authorAvatar ?? item.author_avatar ?? item.creatorAvatar ?? item.creator_avatar ?? undefined,
        }
        
        const rawCommentType = item.commentType ?? item.comment_type ?? 'NORMAL'
        const commentType: 'NORMAL' | 'SUGGESTION' = rawCommentType === 'SUGGESTION' ? 'SUGGESTION' : 'NORMAL'

        const rawStatus = item.status ?? 'PENDING'
        const status: 'PENDING' | 'ACCEPTED' | 'REJECTED' =
          rawStatus === 'ACCEPTED' ? 'ACCEPTED' : rawStatus === 'REJECTED' ? 'REJECTED' : 'PENDING'

        return {
          id: item.id,
          documentId: item.documentId ?? item.document_id ?? 0,
          content: item.content ?? '',
          author,
          parentId: item.parentId ?? item.parent_id ?? undefined,
          replies: item.replies ? item.replies.map(adaptComment) : undefined,
          createdAt: item.createdAt ?? item.created_at ?? item.createTime ?? item.create_time ?? '',
          updatedAt: item.updatedAt ?? item.updated_at ?? item.updateTime ?? item.update_time ?? '',
          commentType,
          originalText: item.originalText ?? item.original_text ?? undefined,
          suggestedText: item.suggestedText ?? item.suggested_text ?? undefined,
          annotationAnchor: item.annotationAnchor ?? item.annotation_anchor ?? undefined,
          status,
        }
      }
      return parsed.map(adaptComment)
    },
    enabled: !!id && enabled,
  })
}

/**
 * Mutation hook to create a document (Markdown text doc)
 */
export function useCreateDocument(projectId?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateDocumentRequest) => {
      const targetProjectId = projectId || data.projectId || 0
      const raw = await documentApi.createDocument(targetProjectId, data)
      const parsed = DocumentDtoSchema.parse(raw)
      return adaptDocument(parsed)
    },
    onSuccess: (data) => {
      const targetProjectId = projectId || data.projectId
      queryClient.invalidateQueries({ queryKey: documentKeys.lists() })
      queryClient.invalidateQueries({ queryKey: documentKeys.stats(targetProjectId) })
      queryClient.invalidateQueries({ queryKey: documentKeys.tags(targetProjectId) })
      toast.success('文档创建成功')
    },
  })
}

/**
 * Mutation hook to update a document details
 */
export function useUpdateDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: UpdateDocumentRequest }) => {
      const raw = await documentApi.updateDocument(id, data)
      const parsed = DocumentDtoSchema.parse(raw)
      return adaptDocument(parsed)
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: documentKeys.lists() })
      queryClient.invalidateQueries({ queryKey: documentKeys.detail(data.id) })
      queryClient.invalidateQueries({ queryKey: documentKeys.versions(data.id) })
      queryClient.invalidateQueries({ queryKey: documentKeys.stats(data.projectId) })
      toast.success('文档更新成功')
    },
  })
}

/**
 * Mutation hook to delete a document
 */
export function useDeleteDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, projectId }: { id: number; projectId?: number }) => {
      await documentApi.deleteDocument(id)
      return { id, projectId }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: documentKeys.lists() })
      queryClient.invalidateQueries({ queryKey: documentKeys.stats(data.projectId) })
      toast.success('文档已删除')
    },
  })
}

/**
 * Mutation hook to upload a file document
 */
export function useUploadDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (formData: FormData) => {
      const raw = await documentApi.uploadDocument(formData)
      const parsed = DocumentDtoSchema.parse(raw)
      return adaptDocument(parsed)
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: documentKeys.lists() })
      queryClient.invalidateQueries({ queryKey: documentKeys.stats(data.projectId) })
      queryClient.invalidateQueries({ queryKey: documentKeys.tags(data.projectId) })
      toast.success('文件上传成功')
    },
  })
}

/**
 * Mutation hook to upload a new version of a document
 */
export function useUploadDocumentVersion(documentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (formData: FormData) => {
      const raw = await documentApi.uploadDocumentVersion(documentId, formData)
      const parsed = DocumentVersionDtoSchema.parse(raw)
      return adaptDocumentVersion(parsed)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: documentKeys.detail(documentId) })
      queryClient.invalidateQueries({ queryKey: documentKeys.versions(documentId) })
      toast.success('新版本文件上传成功')
    },
  })
}

/**
 * Mutation hook to rollback a document to a specific version
 */
export function useRollbackVersion(documentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (versionId: number) => {
      const raw = await documentApi.rollbackToVersion(documentId, versionId)
      const parsed = DocumentDtoSchema.parse(raw)
      return adaptDocument(parsed)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: documentKeys.detail(documentId) })
      queryClient.invalidateQueries({ queryKey: documentKeys.versions(documentId) })
      toast.success('文档版本回滚成功')
    },
  })
}

/**
 * Mutation hook to add a comment to a document
 */
export function useAddComment(documentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: { content: string; parentId?: number }) => {
      return await documentApi.addDocumentComment(documentId, data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: documentKeys.comments(documentId) })
      toast.success('评论发表成功')
    },
  })
}

/**
 * Mutation hook to delete a comment from a document
 */
export function useDeleteComment(documentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (commentId: number) => {
      await documentApi.deleteDocumentComment(documentId, commentId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: documentKeys.comments(documentId) })
      toast.success('评论已删除')
    },
  })
}

/**
 * Mutation hook to move a document to a folder
 */
export function useMoveDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, folderId, projectId }: { id: number; folderId?: number; projectId?: number }) => {
      await documentApi.moveDocument(id, folderId)
      return { id, projectId }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: documentKeys.lists() })
      queryClient.invalidateQueries({ queryKey: documentKeys.detail(data.id) })
      queryClient.invalidateQueries({ queryKey: documentKeys.folders(data.projectId) })
      toast.success('文件移动成功')
    },
  })
}

/**
 * Mutation hook to create a folder
 */
export function useCreateFolder(projectId?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: { name: string; parentId?: number; projectId: number }) => {
      const raw = await documentApi.createFolder(data)
      const parsed = DocumentFolderDtoSchema.parse(raw)
      return adaptDocumentFolder(parsed)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: documentKeys.folders(projectId) })
      toast.success('文件夹创建成功')
    },
  })
}

/**
 * Mutation hook to update a folder
 */
export function useUpdateFolder(projectId?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, name }: { id: number; name: string }) => {
      const raw = await documentApi.updateFolder(id, { name })
      const parsed = DocumentFolderDtoSchema.parse(raw)
      return adaptDocumentFolder(parsed)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: documentKeys.folders(projectId) })
      toast.success('文件夹重命名成功')
    },
  })
}

/**
 * Mutation hook to delete a folder
 */
export function useDeleteFolder(projectId?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await documentApi.deleteFolder(id)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: documentKeys.folders(projectId) })
      toast.success('文件夹已删除')
    },
  })
}

/**
 * Mutation hook to add an annotation (SUGGESTION-type comment)
 */
export function useAddAnnotation(documentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: {
      content?: string
      originalText: string
      suggestedText: string
      annotationAnchor?: string
    }) => {
      return documentApi.addAnnotationComment(documentId, {
        ...data,
        commentType: 'SUGGESTION',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: documentKeys.comments(documentId) })
      toast.success('批注已提交')
    },
    onError: () => {
      toast.error('提交批注失败')
    },
  })
}

/**
 * Mutation hook to accept an annotation suggestion
 */
export function useAcceptAnnotation(documentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (commentId: number) => {
      return documentApi.acceptAnnotation(commentId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: documentKeys.comments(documentId) })
      queryClient.invalidateQueries({ queryKey: documentKeys.detail(documentId) })
      queryClient.invalidateQueries({ queryKey: documentKeys.versions(documentId) })
      toast.success('批注已采纳，文档内容已更新')
    },
    onError: () => {
      toast.error('采纳批注失败')
    },
  })
}

/**
 * Mutation hook to undo an accepted annotation
 */
export function useUndoAcceptAnnotation(documentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (commentId: number) => {
      return documentApi.undoAcceptAnnotation(commentId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: documentKeys.comments(documentId) })
      queryClient.invalidateQueries({ queryKey: documentKeys.detail(documentId) })
      queryClient.invalidateQueries({ queryKey: documentKeys.versions(documentId) })
      toast.success('已撤销采纳，文档内容已还原')
    },
    onError: () => {
      toast.error('撤销采纳失败')
    },
  })
}

