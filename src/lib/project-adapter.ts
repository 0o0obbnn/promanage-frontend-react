import type { Project, ProjectDetail, ProjectMember, ProjectActivity, ProjectStatistics, CreateProjectRequest, UpdateProjectRequest } from '@/types/project'
import { ProjectStatus, ProjectPriority, ProjectType } from '@/types/project'
import type { ProjectDto, ProjectDetailDto, ProjectMemberDto, ProjectActivityDto, ProjectStatisticsDto } from '@/schemas/project'

/**
 * Maps backend integer project status code to frontend ProjectStatus enum string
 */
function isProjectStatus(val: string): val is ProjectStatus {
  const statusValues: string[] = Object.values(ProjectStatus)
  return statusValues.includes(val)
}

/**
 * Maps backend integer project status code or string enum to frontend ProjectStatus enum string
 */
export function mapStatusToDomain(status: number | string): ProjectStatus {
  let finalStatus = 0
  if (typeof status === 'string') {
    if (isProjectStatus(status)) {
      return status
    }
    const parsed = parseInt(status, 10)
    if (!isNaN(parsed)) {
      finalStatus = parsed
    }
  } else {
    finalStatus = status
  }

  switch (finalStatus) {
    case 0:
      return ProjectStatus.PLANNING
    case 1:
      return ProjectStatus.ACTIVE
    case 2:
      return ProjectStatus.COMPLETED
    case 3:
      return ProjectStatus.ARCHIVED
    case 4:
      return ProjectStatus.SUSPENDED
    default:
      return ProjectStatus.PLANNING
  }
}

/**
 * Maps backend string project type to ProjectType enum
 */
function mapTypeToDomain(type: string | null | undefined): ProjectType | undefined {
  if (!type) return undefined
  if (type === 'WEB') return ProjectType.WEB
  if (type === 'APP') return ProjectType.APP
  if (type === 'SYSTEM') return ProjectType.SYSTEM
  if (type === 'OTHER') return ProjectType.OTHER
  return undefined
}

/**
 * Maps frontend ProjectStatus enum string to backend integer status code
 */
export function mapStatusToDto(status: ProjectStatus): number {
  switch (status) {
    case ProjectStatus.PLANNING:
      return 0
    case ProjectStatus.ACTIVE:
      return 1
    case ProjectStatus.COMPLETED:
      return 2
    case ProjectStatus.ARCHIVED:
      return 3
    case ProjectStatus.SUSPENDED:
      return 4
  }
}

function isProjectPriority(val: string): val is ProjectPriority {
  const priorityValues: string[] = Object.values(ProjectPriority)
  return priorityValues.includes(val)
}

/**
 * Maps backend integer project priority code or string enum to frontend ProjectPriority enum string
 */
export function mapPriorityToDomain(priority: number | string): ProjectPriority {
  let finalPriority = 2
  if (typeof priority === 'string') {
    if (isProjectPriority(priority)) {
      return priority
    }
    const parsed = parseInt(priority, 10)
    if (!isNaN(parsed)) {
      finalPriority = parsed
    }
  } else {
    finalPriority = priority
  }

  switch (finalPriority) {
    case 1:
      return ProjectPriority.LOW
    case 2:
      return ProjectPriority.MEDIUM
    case 3:
      return ProjectPriority.HIGH
    case 4:
      return ProjectPriority.URGENT
    default:
      return ProjectPriority.MEDIUM
  }
}

/**
 * Maps frontend ProjectPriority enum string to backend integer priority code
 */
export function mapPriorityToDto(priority: ProjectPriority): number {
  switch (priority) {
    case ProjectPriority.LOW:
      return 1
    case ProjectPriority.MEDIUM:
      return 2
    case ProjectPriority.HIGH:
      return 3
    case ProjectPriority.URGENT:
      return 4
  }
}

/**
 * Convert raw project DTO from backend to domain Project entity used by frontend UI
 */
export function toDomainProject(dto: ProjectDto): Project {
  return {
    id: dto.id,
    name: dto.name,
    code: dto.code,
    description: dto.description || undefined,
    status: mapStatusToDomain(dto.status),
    priority: dto.priority ? mapPriorityToDomain(dto.priority) : undefined,
    type: mapTypeToDomain(dto.type),
    progress: dto.progress,
    ownerId: dto.ownerId,
    ownerName: dto.ownerName || undefined,
    icon: dto.icon || undefined,
    color: dto.color || undefined,
    startDate: dto.startDate || undefined,
    endDate: dto.endDate || undefined,
    actualStartDate: undefined, // unsupported by backend database schema
    actualEndDate: dto.actualEndDate || undefined,
    memberCount: dto.memberCount,
    taskCount: dto.taskCount,
    documentCount: dto.documentCount,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    isPublic: undefined, // unsupported by backend database schema
    allowJoin: undefined, // unsupported by backend database schema
  }
}

interface ToDtoInput {
  status?: ProjectStatus
  priority?: ProjectPriority
  isPublic?: boolean
  allowJoin?: boolean
  actualStartDate?: string
  [key: string]: unknown
}

/**
 * Convert frontend Project entity to backend request payload, filtering unsupported database columns
 */
export function toDtoProject(project: CreateProjectRequest): CreateProjectRequest
export function toDtoProject(project: UpdateProjectRequest): UpdateProjectRequest
export function toDtoProject(
  project: CreateProjectRequest | UpdateProjectRequest | ToDtoInput,
): CreateProjectRequest | UpdateProjectRequest | Record<string, unknown> {
  const result: Record<string, unknown> = { ...project }

  if ('status' in project && project.status !== undefined) {
    result.status = mapStatusToDto(project.status)
  }
  if (project.priority !== undefined) {
    result.priority = project.priority ? mapPriorityToDto(project.priority) : null
  }
  
  // Explicitly remove columns that the backend database tb_project table does not support
  delete result.isPublic
  delete result.allowJoin
  delete result.actualStartDate
  
  return result
}

/**
 * Convert raw project member DTO from backend to domain ProjectMember entity
 */
export function toDomainProjectMember(dto: ProjectMemberDto): ProjectMember {
  return {
    id: dto.id,
    projectId: dto.projectId,
    userId: dto.userId,
    username: dto.username,
    nickname: dto.nickname || undefined,
    realName: dto.realName || undefined,
    avatar: dto.avatar || undefined,
    email: dto.email || undefined,
    roleId: dto.roleId,
    roleName: dto.roleName,
    roleCode: dto.roleCode || undefined,
    joinedAt: dto.joinedAt || dto.joinTime || '',
    status: dto.status === 'DISABLED' || dto.status === 'ACTIVE' || dto.status === 'LOCKED' ? dto.status : undefined
  }
}

/**
 * Convert raw project activity DTO from backend to domain ProjectActivity entity
 */
function toDomainProjectActivity(dto: ProjectActivityDto): ProjectActivity {
  return {
    id: dto.id,
    projectId: dto.projectId,
    userId: dto.userId,
    username: dto.username,
    userName: dto.userName || undefined,
    type: dto.type,
    content: dto.content,
    description: dto.description || undefined,
    createdAt: dto.createdAt
  }
}

/**
 * Convert raw project statistics DTO from backend to domain ProjectStatistics entity
 */
export function toDomainProjectStatistics(dto: ProjectStatisticsDto): ProjectStatistics {
  return {
    totalTasks: dto.totalTasks,
    completedTasks: dto.completedTasks,
    inProgressTasks: dto.inProgressTasks,
    todoTasks: dto.todoTasks,
    totalDocuments: dto.totalDocuments,
    totalMembers: dto.totalMembers,
    completionRate: dto.completionRate,
    recentDocuments: dto.recentDocuments
  }
}

/**
 * Convert raw project detail DTO from backend to domain ProjectDetail entity
 */
export function toDomainProjectDetail(dto: ProjectDetailDto): ProjectDetail {
  return {
    ...toDomainProject(dto),
    members: dto.members ? dto.members.map(toDomainProjectMember) : undefined,
    recentActivities: dto.recentActivities ? dto.recentActivities.map(toDomainProjectActivity) : undefined,
    statistics: dto.statistics ? toDomainProjectStatistics(dto.statistics) : undefined
  }
}
