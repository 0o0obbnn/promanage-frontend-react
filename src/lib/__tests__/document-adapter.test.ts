import { describe, it, expect } from 'vitest'
import {
  mapFileTypeToDomain,
  mapStatusToDomain,
  mapStatusToWire,
  adaptDocument,
  adaptDocumentVersion,
  adaptDocumentFolder,
  adaptDocumentStats
} from '../document-adapter'
import type {
  DocumentDto,
  DocumentVersionDto,
  DocumentFolderDto,
  DocumentStatsDto
} from '@/schemas/document'

describe('document-adapter mappings', () => {
  it('maps fileType values correctly', () => {
    expect(mapFileTypeToDomain('PDF')).toBe('PDF')
    expect(mapFileTypeToDomain('word')).toBe('WORD')
    expect(mapFileTypeToDomain('INVALID')).toBe('OTHER')
    expect(mapFileTypeToDomain(null)).toBe('OTHER')
  })

  it('maps status values correctly (int, string, and fallbacks)', () => {
    expect(mapStatusToDomain(0)).toBe('DRAFT')
    expect(mapStatusToDomain(1)).toBe('UNDER_REVIEW')
    expect(mapStatusToDomain(2)).toBe('APPROVED')
    expect(mapStatusToDomain(3)).toBe('PUBLISHED')
    expect(mapStatusToDomain(4)).toBe('ARCHIVED')
    expect(mapStatusToDomain(5)).toBe('DEPRECATED')
    expect(mapStatusToDomain('PUBLISHED')).toBe('PUBLISHED')
    expect(mapStatusToDomain('archived')).toBe('ARCHIVED')
    expect(mapStatusToDomain('99')).toBe('DRAFT')
    expect(mapStatusToDomain('INVALID')).toBe('DRAFT')
    expect(mapStatusToDomain(null)).toBe('DRAFT')
  })

  it('maps status to wire codes correctly', () => {
    expect(mapStatusToWire('DRAFT')).toBe(0)
    expect(mapStatusToWire('UNDER_REVIEW')).toBe(1)
    expect(mapStatusToWire('APPROVED')).toBe(2)
    expect(mapStatusToWire('PUBLISHED')).toBe(3)
    expect(mapStatusToWire('ARCHIVED')).toBe(4)
    expect(mapStatusToWire('DEPRECATED')).toBe(5)
  })
})

describe('adaptDocument', () => {
  it('adapts a full camelCase Document DTO correctly', () => {
    const dto: DocumentDto = {
      id: 1,
      name: 'Guide',
      projectId: 10,
      projectName: 'Proj Name',
      fileType: 'PDF',
      size: 1024,
      version: '1.1.0',
      tags: ['doc', 'help'],
      author: {
        id: 2,
        name: 'John Doe',
        avatar: 'avatar.png'
      },
      status: 'PUBLISHED',
      url: 'http://test.com/1',
      previewUrl: 'http://test.com/1/preview',
      description: 'Test doc description',
      folderId: 5,
      folderPath: '/Root/Sub',
      downloadCount: 10,
      viewCount: 20,
      priority: 2,
      categoryId: 3,
      contentType: 'pdf',
      reviewer: {
        id: 3,
        name: 'Jane Reviewer',
        avatar: 'jane.png'
      },
      publishedAt: '2026-06-12T12:00:00Z',
      archivedAt: '2026-06-12T13:00:00Z',
      isTemplate: true,
      createdAt: '2026-06-12T10:00:00Z',
      updatedAt: '2026-06-12T11:00:00Z'
    }

    const doc = adaptDocument(dto)
    expect(doc.id).toBe(1)
    expect(doc.name).toBe('Guide')
    expect(doc.projectId).toBe(10)
    expect(doc.projectName).toBe('Proj Name')
    expect(doc.fileType).toBe('PDF')
    expect(doc.size).toBe(1024)
    expect(doc.version).toBe('1.1.0')
    expect(doc.tags).toEqual(['doc', 'help'])
    expect(doc.author.id).toBe(2)
    expect(doc.author.name).toBe('John Doe')
    expect(doc.status).toBe('PUBLISHED')
    expect(doc.url).toBe('http://test.com/1')
    expect(doc.previewUrl).toBe('http://test.com/1/preview')
    expect(doc.description).toBe('Test doc description')
    expect(doc.folderId).toBe(5)
    expect(doc.folderPath).toBe('/Root/Sub')
    expect(doc.downloadCount).toBe(10)
    expect(doc.viewCount).toBe(20)
    expect(doc.priority).toBe(2)
    expect(doc.categoryId).toBe(3)
    expect(doc.contentType).toBe('pdf')
    expect(doc.reviewer?.id).toBe(3)
    expect(doc.reviewer?.name).toBe('Jane Reviewer')
    expect(doc.publishedAt).toBe('2026-06-12T12:00:00Z')
    expect(doc.archivedAt).toBe('2026-06-12T13:00:00Z')
    expect(doc.isTemplate).toBe(true)
    expect(doc.createdAt).toBe('2026-06-12T10:00:00Z')
    expect(doc.updatedAt).toBe('2026-06-12T11:00:00Z')
  })

  it('adapts a snake_case Document DTO and maps integer status correctly', () => {
    const dto: DocumentDto = {
      id: 2,
      title: 'Guide 2',
      project_id: 11,
      project_name: 'Proj Name 2',
      file_type: 'image',
      file_size: 2048,
      current_version: '1.2.0',
      tags: 'doc,help,image', // string list tags compatibility
      creator_id: 4,
      creator_name: 'Jane Creator',
      creator_avatar: 'jane_avatar.png',
      status: 3, // PUBLISHED
      file_url: 'http://test.com/2',
      preview_url: 'http://test.com/2/preview',
      folder_id: 6,
      folder_path: '/Root/Images',
      download_count: 5,
      view_count: 15,
      category_id: 4,
      content_type: 'image/png',
      reviewer_id: 5,
      reviewer_name: 'Bob Reviewer',
      reviewer_avatar: 'bob.png',
      published_at: '2026-06-12T12:05:00Z',
      archived_at: '2026-06-12T13:05:00Z',
      is_template: 1, // number format isTemplate compatibility
      created_at: '2026-06-12T10:05:00Z',
      updated_at: '2026-06-12T11:05:00Z'
    }

    const doc = adaptDocument(dto)
    expect(doc.id).toBe(2)
    expect(doc.name).toBe('Guide 2')
    expect(doc.projectId).toBe(11)
    expect(doc.projectName).toBe('Proj Name 2')
    expect(doc.fileType).toBe('IMAGE')
    expect(doc.size).toBe(2048)
    expect(doc.version).toBe('1.2.0')
    expect(doc.tags).toEqual(['doc', 'help', 'image'])
    expect(doc.author.id).toBe(4)
    expect(doc.author.name).toBe('Jane Creator')
    expect(doc.author.avatar).toBe('jane_avatar.png')
    expect(doc.status).toBe('PUBLISHED')
    expect(doc.url).toBe('http://test.com/2')
    expect(doc.previewUrl).toBe('http://test.com/2/preview')
    expect(doc.folderId).toBe(6)
    expect(doc.folderPath).toBe('/Root/Images')
    expect(doc.downloadCount).toBe(5)
    expect(doc.viewCount).toBe(15)
    expect(doc.categoryId).toBe(4)
    expect(doc.contentType).toBe('image/png')
    expect(doc.reviewer?.id).toBe(5)
    expect(doc.reviewer?.name).toBe('Bob Reviewer')
    expect(doc.reviewer?.avatar).toBe('bob.png')
    expect(doc.publishedAt).toBe('2026-06-12T12:05:00Z')
    expect(doc.archivedAt).toBe('2026-06-12T13:05:00Z')
    expect(doc.isTemplate).toBe(true)
    expect(doc.createdAt).toBe('2026-06-12T10:05:00Z')
    expect(doc.updatedAt).toBe('2026-06-12T11:05:00Z')
  })

  it('maps description to content for markdown, and summary for binary documents', () => {
    const mdDto: DocumentDto = {
      id: 3,
      name: 'README.md',
      projectId: 1,
      fileType: 'OTHER',
      status: 'PUBLISHED',
      contentType: 'markdown',
      content: 'This is markdown body content',
      summary: 'This is markdown summary description'
    }

    const binaryDto: DocumentDto = {
      id: 4,
      name: 'manual.pdf',
      projectId: 1,
      fileType: 'PDF',
      status: 'PUBLISHED',
      contentType: 'application/pdf',
      content: 'This content should be ignored for PDF',
      summary: 'This is PDF summary description'
    }

    const mdDoc = adaptDocument(mdDto)
    expect(mdDoc.description).toBe('This is markdown body content')

    const binaryDoc = adaptDocument(binaryDto)
    expect(binaryDoc.description).toBe('This is PDF summary description')
  })
})

describe('adaptDocumentVersion', () => {
  it('adapts camelCase and snake_case DTO fields correctly', () => {
    const camelDto: DocumentVersionDto = {
      id: 1,
      documentId: 10,
      version: '1.0.0',
      title: 'Initial',
      size: 512,
      url: 'http://test.com/v1',
      changes: 'Initial commit',
      contentType: 'markdown',
      isCurrent: true,
      contentHash: 'hash1',
      author: {
        id: 1,
        name: 'Developer'
      },
      createdAt: '2026-06-12T09:00:00Z'
    }

    const snakeDto: DocumentVersionDto = {
      id: 2,
      document_id: 10,
      version: '1.1.0',
      name: 'Update',
      file_size: 1024,
      file_url: 'http://test.com/v2',
      changelog: 'Added more stuff',
      content_type: 'markdown',
      is_current: 0,
      content_hash: 'hash2',
      creator_id: 2,
      creator_name: 'Developer 2',
      create_time: '2026-06-12T09:30:00Z'
    }

    const camelRes = adaptDocumentVersion(camelDto)
    expect(camelRes.documentId).toBe(10)
    expect(camelRes.size).toBe(512)
    expect(camelRes.changes).toBe('Initial commit')
    expect(camelRes.isCurrent).toBe(true)
    expect(camelRes.author.name).toBe('Developer')

    const snakeRes = adaptDocumentVersion(snakeDto)
    expect(snakeRes.documentId).toBe(10)
    expect(snakeRes.title).toBe('Update')
    expect(snakeRes.size).toBe(1024)
    expect(snakeRes.changes).toBe('Added more stuff')
    expect(snakeRes.isCurrent).toBe(false)
    expect(snakeRes.author.name).toBe('Developer 2')
  })
})

describe('adaptDocumentFolder', () => {
  it('adapts recursive folder DTO correctly', () => {
    const dto: DocumentFolderDto = {
      id: 1,
      name: 'Docs',
      project_id: 10,
      path: '/Docs',
      level: 1,
      document_count: 5,
      children: [
        {
          id: 2,
          name: 'Manuals',
          parent_id: 1,
          project_id: 10,
          path: '/Docs/Manuals',
          level: 2,
          document_count: 3
        }
      ]
    }

    const folder = adaptDocumentFolder(dto)
    expect(folder.id).toBe(1)
    expect(folder.documentCount).toBe(5)
    expect(folder.children).toHaveLength(1)
    expect(folder.children?.[0]?.id).toBe(2)
    expect(folder.children?.[0]?.parentId).toBe(1)
    expect(folder.children?.[0]?.documentCount).toBe(3)
  })
})

describe('adaptDocumentStats', () => {
  it('adapts stats DTO correctly', () => {
    const dto: DocumentStatsDto = {
      total_count: 10,
      total_size: 50000,
      file_type_distribution: [
        { type: 'pdf', count: 4, size: 20000 },
        { type: 'image', count: 6, size: 30000 }
      ],
      recent_uploads: [
        { id: 1, name: 'Upload 1', status: 'PUBLISHED', fileType: 'pdf' }
      ],
      popular_documents: [
        { id: 2, name: 'Popular 1', status: 'PUBLISHED', fileType: 'image' }
      ]
    }

    const stats = adaptDocumentStats(dto)
    expect(stats.totalCount).toBe(10)
    expect(stats.totalSize).toBe(50000)
    expect(stats.fileTypeDistribution).toHaveLength(2)
    expect(stats.fileTypeDistribution?.[0]?.type).toBe('PDF')
    expect(stats.recentUploads).toHaveLength(1)
    expect(stats.recentUploads?.[0]?.id).toBe(1)
    expect(stats.popularDocuments).toHaveLength(1)
    expect(stats.popularDocuments?.[0]?.id).toBe(2)
  })
})
