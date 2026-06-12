import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { projectApi } from '@/api/modules/project'
import type { Project, ProjectDetail, ProjectQueryParams, CreateProjectRequest, UpdateProjectRequest, ProjectMember } from '@/types/project'
import {
  ProjectDtoSchema,
  ProjectDetailDtoSchema,
  ProjectMemberDtoSchema,
  ProjectStatisticsDtoSchema,
} from '@/schemas/project'
import {
  toDomainProject,
  toDtoProject,
  toDomainProjectDetail,
  toDomainProjectMember,
  toDomainProjectStatistics,
} from '@/lib/project-adapter'
import type { PageResult } from '@/types/global'

// Validation envelope helper
const PageResultSchema = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    list: z.array(itemSchema),
    total: z.number(),
    page: z.number().optional().default(1),
    pageSize: z.number().optional().default(10),
    totalPages: z.number().optional().default(1),
  })

/**
 * Query hook for projects list
 */
export function useProjects(params?: ProjectQueryParams) {
  return useQuery({
    queryKey: ['projects', params],
    queryFn: async (): Promise<PageResult<Project>> => {
      const raw = await projectApi.getProjectList(params)
      const parsed = PageResultSchema(ProjectDtoSchema).parse(raw)
      return {
        ...parsed,
        list: parsed.list.map(toDomainProject),
        page: parsed.page,
        pageSize: parsed.pageSize,
        totalPages: parsed.totalPages,
      }
    },
  })
}

/**
 * Query hook for a single project details
 */
export function useProject(id: number, enabled = true) {
  return useQuery({
    queryKey: ['project', id],
    queryFn: async (): Promise<ProjectDetail> => {
      const raw = await projectApi.getProjectDetail(id)
      const parsed = ProjectDetailDtoSchema.parse(raw)
      return toDomainProjectDetail(parsed)
    },
    enabled: !!id && enabled,
  })
}

/**
 * Mutation hook to create a project
 */
export function useCreateProject() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateProjectRequest) => {
      const dto = toDtoProject(data)
      const raw = await projectApi.createProject(dto)
      const parsed = ProjectDtoSchema.parse(raw)
      return toDomainProject(parsed)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
    },
  })
}

/**
 * Mutation hook to update a project
 */
export function useUpdateProject(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: UpdateProjectRequest) => {
      const dto = toDtoProject(data)
      const raw = await projectApi.updateProject(id, dto)
      const parsed = ProjectDtoSchema.parse(raw)
      return toDomainProject(parsed)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      queryClient.invalidateQueries({ queryKey: ['project', id] })
    },
  })
}

/**
 * Mutation hook to delete a project
 */
export function useDeleteProject() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await projectApi.deleteProject(id)
      return id
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      queryClient.invalidateQueries({ queryKey: ['project', id] })
    },
  })
}

/**
 * Mutation hook to archive a project
 */
export function useArchiveProject() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await projectApi.archiveProject(id)
      return id
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      queryClient.invalidateQueries({ queryKey: ['project', id] })
    },
  })
}

/**
 * Mutation hook to restore an archived project
 */
export function useRestoreProject() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await projectApi.restoreProject(id)
      return id
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      queryClient.invalidateQueries({ queryKey: ['project', id] })
    },
  })
}

/**
 * Query hook for project members
 */
export function useProjectMembers(projectId: number) {
  return useQuery({
    queryKey: ['project-members', projectId],
    queryFn: async (): Promise<PageResult<ProjectMember>> => {
      const raw = await projectApi.getProjectMembers(projectId, { page: 1, pageSize: 100 })
      const parsed = PageResultSchema(ProjectMemberDtoSchema).parse(raw)
      return {
        ...parsed,
        list: parsed.list.map(toDomainProjectMember),
        page: parsed.page,
        pageSize: parsed.pageSize,
        totalPages: parsed.totalPages,
      }
    },
    enabled: !!projectId,
  })
}

/**
 * Mutation hook to add a project member
 */
export function useAddProjectMember(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ userId, roleId, remark }: { userId: number; roleId: number; remark?: string }) => {
      const raw = await projectApi.addProjectMember(projectId, userId, roleId, remark)
      const parsed = ProjectMemberDtoSchema.parse(raw)
      return toDomainProjectMember(parsed)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-members', projectId] })
      queryClient.invalidateQueries({ queryKey: ['project', projectId] })
    },
  })
}

/**
 * Mutation hook to update a member's role inside a project
 */
export function useUpdateProjectMemberRole(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ userId, roleId }: { userId: number; roleId: number }) => {
      const raw = await projectApi.updateProjectMemberRole(projectId, userId, roleId)
      const parsed = ProjectMemberDtoSchema.parse(raw)
      return toDomainProjectMember(parsed)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-members', projectId] })
    },
  })
}

/**
 * Mutation hook to remove a member from a project
 */
export function useRemoveProjectMember(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (userId: number) => {
      await projectApi.removeProjectMember(projectId, userId)
      return userId
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-members', projectId] })
      queryClient.invalidateQueries({ queryKey: ['project', projectId] })
    },
  })
}

/**
 * Query hook for project statistics
 */
export function useProjectStatistics(projectId: number) {
  return useQuery({
    queryKey: ['project-statistics', projectId],
    queryFn: async () => {
      const raw = await projectApi.getProjectStatistics(projectId)
      const parsed = ProjectStatisticsDtoSchema.parse(raw)
      return toDomainProjectStatistics(parsed)
    },
    enabled: !!projectId,
  })
}

/**
 * Query hook to dynamically check project code existence
 */
export function useCheckProjectCode(code: string, enabled = false) {
  return useQuery({
    queryKey: ['project-code-check', code],
    queryFn: async () => {
      return await projectApi.checkProjectCode(code)
    },
    enabled: !!code && enabled,
  })
}
