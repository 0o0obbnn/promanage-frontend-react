/**
 * 文档编辑会话 + 分片上传会话 API
 * 契约：docs/current/03-shared-contract/openapi.yaml
 *  - /api/v1/documents/{documentId}/edit-sessions（编辑锁 + 冲突检测）
 *  - /api/v1/documents/upload-sessions（分片断点续传）
 */
import { get, post, put, del } from '../request'

// ── 编辑会话 ──

export interface EditSession {
  sessionId: string
  documentId: number
  projectId?: number
  editorId: number
  /** ACTIVE / EXPIRED / CLOSED */
  status: string
  baseVersion?: number
  currentVersion?: number
  /** 心跳时服务端检测到的版本冲突 */
  hasConflict?: boolean
  lastHeartbeatAt?: string
  startedAt?: string
}

export const editSessionApi = {
  start(documentId: number, projectId?: number): Promise<EditSession> {
    return post<EditSession>(`/api/v1/documents/${documentId}/edit-sessions`, { projectId })
  },
  heartbeat(documentId: number, sessionId: string, clientVersion?: number): Promise<EditSession> {
    return put<EditSession>(
      `/api/v1/documents/${documentId}/edit-sessions/${sessionId}/heartbeat`,
      { clientVersion },
    )
  },
  listActive(documentId: number): Promise<EditSession[]> {
    return get<EditSession[]>(`/api/v1/documents/${documentId}/edit-sessions`)
  },
  close(documentId: number, sessionId: string): Promise<EditSession> {
    return del<EditSession>(`/api/v1/documents/${documentId}/edit-sessions/${sessionId}`)
  },
}

// ── 分片上传会话 ──

export interface UploadSession {
  sessionId: string
  /** PENDING / UPLOADING / COMPLETED / FAILED / EXPIRED */
  status: string
  uploadedBytes?: number
  totalSize?: number
  uploadedChunks?: number
  totalChunks?: number
  progressPercent?: number
  fileUrl?: string
  documentId?: number
}

export interface StartUploadSessionParams {
  projectId: number
  fileName: string
  contentType?: string
  totalSize: number
  chunkSize: number
  title?: string
  description?: string
  folderId?: number
}

export const uploadSessionApi = {
  start(params: StartUploadSessionParams): Promise<UploadSession> {
    return post<UploadSession>('/api/v1/documents/upload-sessions', params)
  },
  appendChunk(sessionId: string, chunk: Blob, chunkIndex: number): Promise<UploadSession> {
    const form = new FormData()
    form.append('file', chunk, 'chunk')
    form.append('chunkIndex', String(chunkIndex))
    return post<UploadSession>(`/api/v1/documents/upload-sessions/${sessionId}/chunks`, form)
  },
  complete(sessionId: string): Promise<UploadSession> {
    return post<UploadSession>(`/api/v1/documents/upload-sessions/${sessionId}/complete`)
  },
  progress(sessionId: string): Promise<UploadSession> {
    return get<UploadSession>(`/api/v1/documents/upload-sessions/${sessionId}/progress`)
  },
}
