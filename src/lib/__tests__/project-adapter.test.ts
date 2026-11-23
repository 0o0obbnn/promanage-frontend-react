import { describe, it, expect } from 'vitest'
import {
  mapStatusToDomain,
  mapStatusToDto,
  mapPriorityToDomain,
  mapPriorityToDto,
  toDomainProject,
  toDtoProject,
  toDomainProjectMember
} from '../project-adapter'
import { ProjectStatus, ProjectPriority, ProjectType } from '@/types/project'
import type { Project } from '@/types/project'
import type { ProjectDto, ProjectMemberDto } from '@/schemas/project'

describe('project-adapter mappings', () => {
  it('maps integer status codes to domain strings', () => {
    expect(mapStatusToDomain(0)).toBe(ProjectStatus.PLANNING)
    expect(mapStatusToDomain(1)).toBe(ProjectStatus.ACTIVE)
    expect(mapStatusToDomain(2)).toBe(ProjectStatus.COMPLETED)
    expect(mapStatusToDomain(3)).toBe(ProjectStatus.ARCHIVED)
    expect(mapStatusToDomain(4)).toBe(ProjectStatus.SUSPENDED)
    expect(mapStatusToDomain(999)).toBe(ProjectStatus.PLANNING) // fallback
  })

  it('maps domain status strings to integer codes', () => {
    expect(mapStatusToDto(ProjectStatus.PLANNING)).toBe(0)
    expect(mapStatusToDto(ProjectStatus.ACTIVE)).toBe(1)
    expect(mapStatusToDto(ProjectStatus.COMPLETED)).toBe(2)
    expect(mapStatusToDto(ProjectStatus.ARCHIVED)).toBe(3)
    expect(mapStatusToDto(ProjectStatus.SUSPENDED)).toBe(4)
  })

  it('maps integer priority codes to domain strings', () => {
    expect(mapPriorityToDomain(1)).toBe(ProjectPriority.LOW)
    expect(mapPriorityToDomain(2)).toBe(ProjectPriority.MEDIUM)
    expect(mapPriorityToDomain(3)).toBe(ProjectPriority.HIGH)
    expect(mapPriorityToDomain(4)).toBe(ProjectPriority.URGENT)
    expect(mapPriorityToDomain(0)).toBe(ProjectPriority.MEDIUM) // fallback
  })

  it('maps domain priority strings to integer codes', () => {
    expect(mapPriorityToDto(ProjectPriority.LOW)).toBe(1)
    expect(mapPriorityToDto(ProjectPriority.MEDIUM)).toBe(2)
    expect(mapPriorityToDto(ProjectPriority.HIGH)).toBe(3)
    expect(mapPriorityToDto(ProjectPriority.URGENT)).toBe(4)
  })
})

describe('toDomainProject conversion', () => {
  it('converts a full ProjectDto to a Project domain object', () => {
    const dto: ProjectDto = {
      id: 42,
      name: 'Test Project',
      code: 'PROJ-42',
      description: 'Some description',
      status: 1,
      priority: 3,
      type: 'WEB',
      progress: 45,
      ownerId: 2,
      ownerName: 'Project Owner',
      icon: 'folder',
      color: '#1890ff',
      startDate: '2026-06-01',
      endDate: '2026-12-31',
      actualEndDate: '2026-12-15',
      memberCount: 5,
      taskCount: 12,
      documentCount: 3,
      createdAt: '2026-06-01T00:00:00Z',
      updatedAt: '2026-06-10T12:00:00Z',
    }

    const domain = toDomainProject(dto)

    expect(domain.id).toBe(42)
    expect(domain.name).toBe('Test Project')
    expect(domain.code).toBe('PROJ-42')
    expect(domain.description).toBe('Some description')
    expect(domain.status).toBe(ProjectStatus.ACTIVE)
    expect(domain.priority).toBe(ProjectPriority.HIGH)
    expect(domain.type).toBe(ProjectType.WEB)
    expect(domain.progress).toBe(45)
    expect(domain.ownerId).toBe(2)
    expect(domain.ownerName).toBe('Project Owner')
    expect(domain.startDate).toBe('2026-06-01')
    expect(domain.endDate).toBe('2026-12-31')
    expect(domain.actualEndDate).toBe('2026-12-15')
    expect(domain.actualStartDate).toBeUndefined() // db unsupported
    expect(domain.isPublic).toBeUndefined() // db unsupported
    expect(domain.allowJoin).toBeUndefined() // db unsupported
  })
})

describe('toDtoProject conversion', () => {
  it('serializes domain status and priority to integer codes', () => {
    const domain: Partial<Project> = {
      status: ProjectStatus.COMPLETED,
      priority: ProjectPriority.URGENT,
      name: 'Updated Name',
    }

    const dtoPayload = toDtoProject(domain)

    expect(dtoPayload.status).toBe(2)
    expect(dtoPayload.priority).toBe(4)
    expect(dtoPayload.name).toBe('Updated Name')
  })

  it('deletes db unsupported columns from request payloads', () => {
    const domain: Partial<Project> = {
      isPublic: true,
      allowJoin: false,
      actualStartDate: '2026-06-05',
      name: 'No Extra Fields',
    }

    const dtoPayload = toDtoProject(domain)

    expect(dtoPayload.isPublic).toBeUndefined()
    expect(dtoPayload.allowJoin).toBeUndefined()
    expect(dtoPayload.actualStartDate).toBeUndefined()
    expect(dtoPayload.name).toBe('No Extra Fields')
  })
})

describe('toDomainProjectMember conversion', () => {
  it('converts raw member DTO to domain ProjectMember object', () => {
    const dto: ProjectMemberDto = {
      id: 1,
      projectId: 10,
      userId: 5,
      username: 'dev_user',
      nickname: 'Developer Nickname',
      realName: 'Dev User',
      avatar: 'avatar.png',
      email: 'dev@test.com',
      roleId: 5,
      roleName: 'DEVELOPER',
      roleCode: 'ROLE_DEVELOPER',
      joinTime: '2026-06-01T00:00:00Z',
      status: 1
    }

    const domain = toDomainProjectMember(dto)

    expect(domain.id).toBe(1)
    expect(domain.projectId).toBe(10)
    expect(domain.userId).toBe(5)
    expect(domain.username).toBe('dev_user')
    expect(domain.realName).toBe('Dev User')
    expect(domain.roleId).toBe(5)
    expect(domain.roleCode).toBe('ROLE_DEVELOPER')
    expect(domain.joinedAt).toBe('2026-06-01T00:00:00Z')
  })
})
