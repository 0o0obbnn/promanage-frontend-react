/**
 * 分片断点续传上传器
 * 大文件按 CHUNK_SIZE 切片，逐片 appendChunk，全部完成后 complete 创建文档。
 * 断点恢复：传入已有 sessionId 时先查 progress，跳过已上传分片续传。
 */
import { uploadSessionApi } from '@/api/modules/documentSession'

export const CHUNK_SIZE = 5 * 1024 * 1024

export interface ResumableUploadParams {
  file: File
  projectId: number
  title?: string
  description?: string
  folderId?: number
  /** 已有会话 ID（断点续传），不传则新建会话 */
  existingSessionId?: string
  onProgress?: (percent: number, uploadedChunks: number, totalChunks: number) => void
  /** 每片上传前的回调（可拿到 sessionId 持久化用于刷新后恢复） */
  onSessionStarted?: (sessionId: string, totalChunks: number) => void
}

export interface ResumableUploadResult {
  sessionId: string
  documentId?: number
  fileUrl?: string
}

export async function resumableUpload(params: ResumableUploadParams): Promise<ResumableUploadResult> {
  const { file, projectId, title, description, folderId, existingSessionId, onProgress, onSessionStarted } = params
  const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE))

  let sessionId: string
  let startChunk = 0

  if (existingSessionId) {
    // 断点恢复：查询已上传进度，跳过已完成分片
    const progress = await uploadSessionApi.progress(existingSessionId)
    if (progress.status === 'COMPLETED') {
      onProgress?.(100, totalChunks, totalChunks)
      return { sessionId: existingSessionId, documentId: progress.documentId, fileUrl: progress.fileUrl }
    }
    sessionId = existingSessionId
    startChunk = Math.min(progress.uploadedChunks ?? 0, totalChunks)
  } else {
    const session = await uploadSessionApi.start({
      projectId,
      fileName: file.name,
      contentType: file.type || undefined,
      totalSize: file.size,
      chunkSize: CHUNK_SIZE,
      title,
      description,
      folderId,
    })
    sessionId = session.sessionId
  }

  onSessionStarted?.(sessionId, totalChunks)

  for (let index = startChunk; index < totalChunks; index++) {
    const blob = file.slice(index * CHUNK_SIZE, Math.min((index + 1) * CHUNK_SIZE, file.size))
    const res = await uploadSessionApi.appendChunk(sessionId, blob, index)
    onProgress?.(res.progressPercent ?? ((index + 1) / totalChunks) * 100, index + 1, totalChunks)
  }

  const done = await uploadSessionApi.complete(sessionId)
  onProgress?.(100, totalChunks, totalChunks)
  return { sessionId, documentId: done.documentId, fileUrl: done.fileUrl }
}
