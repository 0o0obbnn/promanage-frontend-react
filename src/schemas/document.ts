import { z } from 'zod'

/**
 * File type enum schemas
 */
export const FileTypeSchema = z.enum([
  'PDF',
  'WORD',
  'EXCEL',
  'PPT',
  'IMAGE',
  'VIDEO',
  'AUDIO',
  'ZIP',
  'OTHER',
])
export type FileTypeType = z.infer<typeof FileTypeSchema>

/**
 * Document status enum schemas
 */
export const DocumentStatusSchema = z.enum([
  'DRAFT',
  'UNDER_REVIEW',
  'PUBLISHED',
  'ARCHIVED',
  'APPROVED',
  'DEPRECATED',
])
export type DocumentStatusType = z.infer<typeof DocumentStatusSchema>

/**
 * Document DTO Schema (raw backend response structure)
 */
export const DocumentDtoSchema = z.object({
  id: z.number(),
  name: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  projectId: z.number().nullable().optional(),
  project_id: z.number().nullable().optional(),
  projectName: z.string().nullable().optional(),
  project_name: z.string().nullable().optional(),
  fileType: z.string().nullable().optional(),
  file_type: z.string().nullable().optional(),
  size: z.number().nullable().optional(),
  fileSize: z.number().nullable().optional(),
  file_size: z.number().nullable().optional(),
  version: z.string().nullable().optional(),
  currentVersion: z.string().nullable().optional(),
  current_version: z.string().nullable().optional(),
  tags: z.union([z.array(z.string()), z.string()]).nullable().optional(),
  
  // Author compatibility fields
  authorId: z.number().nullable().optional(),
  author_id: z.number().nullable().optional(),
  creatorId: z.number().nullable().optional(),
  creator_id: z.number().nullable().optional(),
  authorName: z.string().nullable().optional(),
  author_name: z.string().nullable().optional(),
  creatorName: z.string().nullable().optional(),
  creator_name: z.string().nullable().optional(),
  authorAvatar: z.string().nullable().optional(),
  author_avatar: z.string().nullable().optional(),
  creatorAvatar: z.string().nullable().optional(),
  creator_avatar: z.string().nullable().optional(),
  author: z.object({
    id: z.number(),
    name: z.string().nullable().optional(),
    displayName: z.string().nullable().optional(),
    display_name: z.string().nullable().optional(),
    username: z.string().nullable().optional(),
    avatar: z.string().nullable().optional(),
  }).nullable().optional(),

  // Status mapping
  status: z.union([z.number().int(), z.string()]),
  
  url: z.string().nullable().optional(),
  fileUrl: z.string().nullable().optional(),
  file_url: z.string().nullable().optional(),
  previewUrl: z.string().nullable().optional(),
  preview_url: z.string().nullable().optional(),
  content: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  summary: z.string().nullable().optional(),
  
  folderId: z.number().nullable().optional(),
  folder_id: z.number().nullable().optional(),
  folderPath: z.string().nullable().optional(),
  folder_path: z.string().nullable().optional(),
  
  downloadCount: z.number().nullable().optional(),
  download_count: z.number().nullable().optional(),
  viewCount: z.number().nullable().optional(),
  view_count: z.number().nullable().optional(),
  
  priority: z.union([z.number(), z.string()]).nullable().optional(),
  categoryId: z.number().nullable().optional(),
  category_id: z.number().nullable().optional(),
  contentType: z.string().nullable().optional(),
  content_type: z.string().nullable().optional(),
  
  // Reviewer compatibility fields
  reviewerId: z.number().nullable().optional(),
  reviewer_id: z.number().nullable().optional(),
  reviewerName: z.string().nullable().optional(),
  reviewer_name: z.string().nullable().optional(),
  reviewerAvatar: z.string().nullable().optional(),
  reviewer_avatar: z.string().nullable().optional(),
  reviewer: z.object({
    id: z.number(),
    name: z.string(),
    avatar: z.string().nullable().optional(),
  }).nullable().optional(),
  
  publishedAt: z.string().nullable().optional(),
  published_at: z.string().nullable().optional(),
  archivedAt: z.string().nullable().optional(),
  archived_at: z.string().nullable().optional(),
  isTemplate: z.union([z.boolean(), z.number()]).nullable().optional(),
  is_template: z.union([z.boolean(), z.number()]).nullable().optional(),

  createdAt: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  createTime: z.string().nullable().optional(),
  create_time: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
  updateTime: z.string().nullable().optional(),
  update_time: z.string().nullable().optional(),
})

export type DocumentDto = z.infer<typeof DocumentDtoSchema>

/**
 * Document Version DTO Schema (raw backend response structure)
 */
export const DocumentVersionDtoSchema = z.object({
  id: z.number(),
  documentId: z.number().nullable().optional(),
  document_id: z.number().nullable().optional(),
  version: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  size: z.number().nullable().optional(),
  fileSize: z.number().nullable().optional(),
  file_size: z.number().nullable().optional(),
  url: z.string().nullable().optional(),
  fileUrl: z.string().nullable().optional(),
  file_url: z.string().nullable().optional(),
  changes: z.string().nullable().optional(),
  changeLog: z.string().nullable().optional(),
  changelog: z.string().nullable().optional(),
  change_log: z.string().nullable().optional(),
  contentType: z.string().nullable().optional(),
  content_type: z.string().nullable().optional(),
  isCurrent: z.union([z.boolean(), z.number()]).nullable().optional(),
  is_current: z.union([z.boolean(), z.number()]).nullable().optional(),
  contentHash: z.string().nullable().optional(),
  content_hash: z.string().nullable().optional(),
  
  // Author compatibility fields
  authorId: z.number().nullable().optional(),
  author_id: z.number().nullable().optional(),
  creatorId: z.number().nullable().optional(),
  creator_id: z.number().nullable().optional(),
  authorName: z.string().nullable().optional(),
  author_name: z.string().nullable().optional(),
  creatorName: z.string().nullable().optional(),
  creator_name: z.string().nullable().optional(),
  authorAvatar: z.string().nullable().optional(),
  author_avatar: z.string().nullable().optional(),
  creatorAvatar: z.string().nullable().optional(),
  creator_avatar: z.string().nullable().optional(),
  author: z.object({
    id: z.number(),
    name: z.string().nullable().optional(),
    displayName: z.string().nullable().optional(),
    display_name: z.string().nullable().optional(),
    username: z.string().nullable().optional(),
    avatar: z.string().nullable().optional(),
  }).nullable().optional(),

  createdAt: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  createTime: z.string().nullable().optional(),
  create_time: z.string().nullable().optional(),
})

export type DocumentVersionDto = z.infer<typeof DocumentVersionDtoSchema>

export interface DocumentFolderDto {
  id: number
  name: string
  parentId?: number | null
  parent_id?: number | null
  projectId?: number | null
  project_id?: number | null
  path?: string | null
  level?: number | null
  documentCount?: number | null
  document_count?: number | null
  children?: DocumentFolderDto[] | null
  createdAt?: string | null
  created_at?: string | null
  createTime?: string | null
  create_time?: string | null
  updatedAt?: string | null
  updated_at?: string | null
  updateTime?: string | null
  update_time?: string | null
}

/**
 * Document Folder DTO Schema (raw backend response structure, lazy evaluated for recursive children)
 */
export const DocumentFolderDtoSchema: z.ZodType<DocumentFolderDto> = z.lazy(() => z.object({
  id: z.number(),
  name: z.string(),
  parentId: z.number().nullable().optional(),
  parent_id: z.number().nullable().optional(),
  projectId: z.number().nullable().optional(),
  project_id: z.number().nullable().optional(),
  path: z.string().nullable().optional(),
  level: z.number().nullable().optional(),
  documentCount: z.number().nullable().optional(),
  document_count: z.number().nullable().optional(),
  children: z.array(DocumentFolderDtoSchema).nullable().optional(),
  createdAt: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  createTime: z.string().nullable().optional(),
  create_time: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
  updateTime: z.string().nullable().optional(),
  update_time: z.string().nullable().optional(),
}))

/**
 * Document Statistics DTO Schema
 */
export const DocumentStatsDtoSchema = z.object({
  totalCount: z.number().nullable().optional(),
  total_count: z.number().nullable().optional(),
  totalSize: z.number().nullable().optional(),
  total_size: z.number().nullable().optional(),
  fileTypeDistribution: z.array(z.object({
    type: z.string(),
    count: z.number(),
    size: z.number(),
  })).nullable().optional(),
  file_type_distribution: z.array(z.object({
    type: z.string(),
    count: z.number(),
    size: z.number(),
  })).nullable().optional(),
  recentUploads: z.array(DocumentDtoSchema).nullable().optional(),
  recent_uploads: z.array(DocumentDtoSchema).nullable().optional(),
  popularDocuments: z.array(DocumentDtoSchema).nullable().optional(),
  popular_documents: z.array(DocumentDtoSchema).nullable().optional(),
})

export type DocumentStatsDto = z.infer<typeof DocumentStatsDtoSchema>

export interface CommentDto {
  id: number
  documentId?: number | null
  document_id?: number | null
  content?: string | null
  authorId?: number | null
  author_id?: number | null
  creatorId?: number | null
  creator_id?: number | null
  authorName?: string | null
  author_name?: string | null
  creatorName?: string | null
  creator_name?: string | null
  authorAvatar?: string | null
  author_avatar?: string | null
  creatorAvatar?: string | null
  creator_avatar?: string | null
  author?: {
    id: number
    name?: string | null
    displayName?: string | null
    display_name?: string | null
    username?: string | null
    avatar?: string | null
  } | null
  parentId?: number | null
  parent_id?: number | null
  replies?: CommentDto[] | null
  createdAt?: string | null
  created_at?: string | null
  createTime?: string | null
  create_time?: string | null
  updatedAt?: string | null
  updated_at?: string | null
  updateTime?: string | null
  update_time?: string | null
  commentType?: string | null
  comment_type?: string | null
  originalText?: string | null
  original_text?: string | null
  suggestedText?: string | null
  suggested_text?: string | null
  annotationAnchor?: string | null
  annotation_anchor?: string | null
  status?: string | null
}

export const CommentDtoSchema: z.ZodType<CommentDto> = z.lazy(() => z.object({
  id: z.number(),
  documentId: z.number().nullable().optional(),
  document_id: z.number().nullable().optional(),
  content: z.string().nullable().optional(),
  authorId: z.number().nullable().optional(),
  author_id: z.number().nullable().optional(),
  creatorId: z.number().nullable().optional(),
  creator_id: z.number().nullable().optional(),
  authorName: z.string().nullable().optional(),
  author_name: z.string().nullable().optional(),
  creatorName: z.string().nullable().optional(),
  creator_name: z.string().nullable().optional(),
  authorAvatar: z.string().nullable().optional(),
  author_avatar: z.string().nullable().optional(),
  creatorAvatar: z.string().nullable().optional(),
  creator_avatar: z.string().nullable().optional(),
  author: z.object({
    id: z.number(),
    name: z.string().nullable().optional(),
    displayName: z.string().nullable().optional(),
    display_name: z.string().nullable().optional(),
    username: z.string().nullable().optional(),
    avatar: z.string().nullable().optional(),
  }).nullable().optional(),
  parentId: z.number().nullable().optional(),
  parent_id: z.number().nullable().optional(),
  replies: z.array(CommentDtoSchema).nullable().optional(),
  createdAt: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  createTime: z.string().nullable().optional(),
  create_time: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
  updateTime: z.string().nullable().optional(),
  update_time: z.string().nullable().optional(),
  commentType: z.string().nullable().optional(),
  comment_type: z.string().nullable().optional(),
  originalText: z.string().nullable().optional(),
  original_text: z.string().nullable().optional(),
  suggestedText: z.string().nullable().optional(),
  suggested_text: z.string().nullable().optional(),
  annotationAnchor: z.string().nullable().optional(),
  annotation_anchor: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
}))
