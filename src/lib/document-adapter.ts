import type {
  FileType,
  DocumentStatus,
  Document,
  DocumentVersion,
  DocumentFolder,
  DocumentStats
} from '@/types/document'

import type {
  DocumentDto,
  DocumentVersionDto,
  DocumentFolderDto,
  DocumentStatsDto
} from '@/schemas/document'

/**
 * Mapping table for status integer codes to strings
 */
export const STATUS_INT_TO_STRING: Record<number, DocumentStatus> = {
  0: 'DRAFT',
  1: 'UNDER_REVIEW',
  2: 'APPROVED',
  3: 'PUBLISHED',
  4: 'ARCHIVED',
  5: 'DEPRECATED',
}

function isFileType(type: string): type is FileType {
  const validTypes = ['PDF', 'WORD', 'EXCEL', 'PPT', 'IMAGE', 'VIDEO', 'AUDIO', 'ZIP', 'OTHER', 'MD']
  return validTypes.includes(type)
}

function isDocumentStatus(status: string): status is DocumentStatus {
  const validStatuses = ['DRAFT', 'UNDER_REVIEW', 'PUBLISHED', 'ARCHIVED', 'APPROVED', 'DEPRECATED']
  return validStatuses.includes(status)
}

/**
 * Maps backend fileType string to domain FileType
 */
export function mapFileTypeToDomain(type: string | null | undefined): FileType {
  if (!type) return 'OTHER'
  const t = type.toUpperCase()
  if (isFileType(t)) {
    return t
  }
  return 'OTHER'
}

/**
 * Maps backend status to domain DocumentStatus
 */
export function mapStatusToDomain(status: number | string | null | undefined): DocumentStatus {
  if (status === null || status === undefined) return 'DRAFT'
  if (typeof status === 'string') {
    const s = status.toUpperCase()
    if (isDocumentStatus(s)) {
      return s
    }
    const parsed = parseInt(status, 10)
    if (isNaN(parsed)) return 'DRAFT'
    status = parsed
  }
  return STATUS_INT_TO_STRING[status] || 'DRAFT'
}

/**
 * Maps domain DocumentStatus to backend integer status code
 */
export function mapStatusToWire(status: DocumentStatus): number {
  switch (status) {
    case 'DRAFT': return 0
    case 'UNDER_REVIEW': return 1
    case 'APPROVED': return 2
    case 'PUBLISHED': return 3
    case 'ARCHIVED': return 4
    case 'DEPRECATED': return 5
  }
}

/**
 * Maps raw backend document DTO to domain Document
 */
/** 后端 Priority 枚举 apiValue（LOW/MEDIUM/HIGH/URGENT）归一化为域模型数字 1-4；数字直通。 */
function normalizeDocumentPriority(raw: string | number | null | undefined): number | undefined {
  if (raw === null || raw === undefined) return undefined
  if (typeof raw === 'number') return raw
  switch (raw.toUpperCase()) {
    case 'LOW': return 1
    case 'MEDIUM': return 2
    case 'HIGH': return 3
    case 'URGENT': return 4
    default: return undefined
  }
}

export function adaptDocument(dto: DocumentDto): Document {
  const status = mapStatusToDomain(dto.status)
  let fileType = mapFileTypeToDomain(dto.fileType ?? dto.file_type)
  if (fileType === 'OTHER') {
    const filename = (dto.name ?? dto.title ?? dto.url ?? dto.fileUrl ?? dto.file_url ?? '').toLowerCase()
    const contentType = (dto.contentType ?? dto.content_type ?? '').toLowerCase()
    if (filename.endsWith('.docx') || contentType.includes('wordprocessingml') || contentType.includes('msword')) {
      fileType = 'WORD'
    } else if (filename.endsWith('.xlsx') || filename.endsWith('.xls') || contentType.includes('spreadsheetml') || contentType.includes('ms-excel')) {
      fileType = 'EXCEL'
    } else if (filename.endsWith('.pdf') || contentType === 'application/pdf') {
      fileType = 'PDF'
    } else if (contentType.startsWith('image/') || filename.match(/\.(png|jpe?g|gif|webp|bmp|svg)$/)) {
      fileType = 'IMAGE'
    } else if (filename.endsWith('.md') || contentType === 'markdown' || contentType.startsWith('text/markdown')) {
      fileType = 'MD'
    }
  }
  const size = dto.size ?? dto.fileSize ?? dto.file_size ?? 0
  const version = dto.version ?? dto.currentVersion ?? dto.current_version ?? '1.0.0'
  
  let tags: string[] = []
  if (Array.isArray(dto.tags)) {
    tags = dto.tags
  } else if (typeof dto.tags === 'string' && dto.tags) {
    tags = dto.tags.split(',').map(t => t.trim()).filter(Boolean)
  }

  const author = dto.author
    ? {
        id: dto.author.id,
        name: dto.author.name ?? dto.author.displayName ?? dto.author.display_name ?? dto.author.username ?? 'Unknown',
        avatar: dto.author.avatar ?? undefined,
      }
    : {
        id: dto.authorId ?? dto.author_id ?? dto.creatorId ?? dto.creator_id ?? 0,
        name: dto.authorName ?? dto.author_name ?? dto.creatorName ?? dto.creator_name ?? 'Unknown',
        avatar: dto.authorAvatar ?? dto.author_avatar ?? dto.creatorAvatar ?? dto.creator_avatar ?? undefined
      }

  const reviewer = dto.reviewer
    ? {
        id: dto.reviewer.id,
        name: dto.reviewer.name ?? 'Unknown',
        avatar: dto.reviewer.avatar ?? undefined,
      }
    : (dto.reviewerId || dto.reviewer_id ? {
        id: dto.reviewerId ?? dto.reviewer_id ?? 0,
        name: dto.reviewerName ?? dto.reviewer_name ?? 'Unknown',
        avatar: dto.reviewerAvatar ?? dto.reviewer_avatar ?? undefined
      } : undefined)

  const isTemplateVal = dto.isTemplate ?? dto.is_template
  const isTemplate = typeof isTemplateVal === 'boolean'
    ? isTemplateVal
    : (isTemplateVal === 1)

  const isBinary = !((dto.contentType === 'markdown' || (dto.name ?? dto.title ?? '').toLowerCase().endsWith('.md')) &&
                     !['WORD', 'EXCEL', 'PDF', 'IMAGE', 'VIDEO', 'AUDIO', 'ZIP'].includes(fileType))

  const docDescription = isBinary
    ? (dto.summary ?? dto.description ?? undefined)
    : (dto.content ?? dto.description ?? undefined)

  return {
    id: dto.id,
    name: dto.name ?? dto.title ?? 'Untitled',
    projectId: dto.projectId ?? dto.project_id ?? 0,
    projectName: dto.projectName ?? dto.project_name ?? undefined,
    fileType,
    size,
    version,
    tags,
    author,
    status,
    url: dto.url ?? dto.fileUrl ?? dto.file_url ?? '',
    previewUrl: dto.previewUrl ?? dto.preview_url ?? undefined,
    description: docDescription,
    folderId: dto.folderId ?? dto.folder_id ?? undefined,
    folderPath: dto.folderPath ?? dto.folder_path ?? undefined,
    downloadCount: dto.downloadCount ?? dto.download_count ?? 0,
    viewCount: dto.viewCount ?? dto.view_count ?? 0,
    priority: normalizeDocumentPriority(dto.priority),
    categoryId: dto.categoryId ?? dto.category_id ?? undefined,
    contentType: dto.contentType ?? dto.content_type ?? undefined,
    reviewer,
    publishedAt: dto.publishedAt ?? dto.published_at ?? undefined,
    archivedAt: dto.archivedAt ?? dto.archived_at ?? undefined,
    isTemplate,
    createdAt: dto.createdAt ?? dto.created_at ?? dto.createTime ?? dto.create_time ?? '',
    updatedAt: dto.updatedAt ?? dto.updated_at ?? dto.updateTime ?? dto.update_time ?? '',
  }
}

/**
 * Maps raw backend document version DTO to domain DocumentVersion
 */
export function adaptDocumentVersion(dto: DocumentVersionDto): DocumentVersion {
  const size = dto.size ?? dto.fileSize ?? dto.file_size ?? 0
  const url = dto.url ?? dto.fileUrl ?? dto.file_url ?? ''
  const changes = dto.changes ?? dto.changeLog ?? dto.changelog ?? dto.change_log ?? ''
  
  const isCurrentVal = dto.isCurrent ?? dto.is_current
  const isCurrent = typeof isCurrentVal === 'boolean'
    ? isCurrentVal
    : (isCurrentVal === 1)

  const author = dto.author
    ? {
        id: dto.author.id,
        name: dto.author.name ?? dto.author.displayName ?? dto.author.display_name ?? dto.author.username ?? 'Unknown',
        avatar: dto.author.avatar ?? undefined,
      }
    : {
        id: dto.authorId ?? dto.author_id ?? dto.creatorId ?? dto.creator_id ?? 0,
        name: dto.authorName ?? dto.author_name ?? dto.creatorName ?? dto.creator_name ?? 'Unknown',
        avatar: dto.authorAvatar ?? dto.author_avatar ?? dto.creatorAvatar ?? dto.creator_avatar ?? undefined
      }

  return {
    id: dto.id,
    documentId: dto.documentId ?? dto.document_id ?? 0,
    version: dto.version ?? '1.0.0',
    title: dto.title ?? dto.name ?? 'Untitled',
    size,
    url,
    changes,
    contentType: dto.contentType ?? dto.content_type ?? 'markdown',
    isCurrent,
    contentHash: dto.contentHash ?? dto.content_hash ?? undefined,
    author,
    createdAt: dto.createdAt ?? dto.created_at ?? dto.createTime ?? dto.create_time ?? '',
  }
}

/**
 * Maps raw backend document folder DTO to domain DocumentFolder
 */
export function adaptDocumentFolder(dto: DocumentFolderDto): DocumentFolder {
  return {
    id: dto.id,
    name: dto.name,
    parentId: dto.parentId ?? dto.parent_id ?? undefined,
    projectId: dto.projectId ?? dto.project_id ?? 0,
    path: dto.path ?? '',
    level: dto.level ?? 1,
    documentCount: dto.documentCount ?? dto.document_count ?? 0,
    children: dto.children ? dto.children.map(adaptDocumentFolder) : undefined,
    createdAt: dto.createdAt ?? dto.created_at ?? dto.createTime ?? dto.create_time ?? '',
    updatedAt: dto.updatedAt ?? dto.updated_at ?? dto.updateTime ?? dto.update_time ?? '',
  }
}

/**
 * Maps raw backend document stats DTO to domain DocumentStats
 */
export function adaptDocumentStats(dto: DocumentStatsDto): DocumentStats {
  const totalCount = dto.totalCount ?? dto.total_count ?? 0
  const totalSize = dto.totalSize ?? dto.total_size ?? 0
  
  const rawDist = dto.fileTypeDistribution ?? dto.file_type_distribution ?? []
  const fileTypeDistribution = rawDist.map(item => ({
    type: mapFileTypeToDomain(item.type),
    count: item.count,
    size: item.size
  }))

  const recentUploads = (dto.recentUploads ?? dto.recent_uploads ?? []).map(adaptDocument)
  const popularDocuments = (dto.popularDocuments ?? dto.popular_documents ?? []).map(adaptDocument)

  return {
    totalCount,
    totalSize,
    fileTypeDistribution,
    recentUploads,
    popularDocuments
  }
}
