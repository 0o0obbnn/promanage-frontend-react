import { z } from 'zod'

/**
 * Project status enum schemas (frontend representations)
 */
export const ProjectStatusSchema = z.enum(['PLANNING', 'ACTIVE', 'COMPLETED', 'ARCHIVED', 'SUSPENDED'])
export type ProjectStatusType = z.infer<typeof ProjectStatusSchema>

/**
 * Project priority enum schemas (frontend representations)
 */
export const ProjectPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
export type ProjectPriorityType = z.infer<typeof ProjectPrioritySchema>

/**
 * Project type enum schemas (frontend representations)
 */
export const ProjectTypeSchema = z.enum(['WEB', 'APP', 'SYSTEM', 'OTHER'])
export type ProjectTypeType = z.infer<typeof ProjectTypeSchema>

/**
 * Project DTO Schema (raw backend response structure)
 */
export const ProjectDtoSchema = z.object({
  id: z.number(),
  name: z.string(),
  code: z.string(),
  description: z.string().nullable().optional(),
  status: z.union([z.number(), z.string()]), // int code or string enum
  priority: z.union([z.number(), z.string()]).nullable().optional(), // int code or string enum
  type: z.string().nullable().optional(),
  progress: z.number().nullable().optional().transform((val) => val ?? 0),
  ownerId: z.number(),
  ownerName: z.string().nullable().optional(),
  icon: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  actualEndDate: z.string().nullable().optional(),
  memberCount: z.number().optional(),
  taskCount: z.number().optional(),
  documentCount: z.number().optional(),
  createdAt: z.string(),
  updatedAt: z.string()
})

export type ProjectDto = z.infer<typeof ProjectDtoSchema>

/**
 * Project Member DTO Schema
 */
export const ProjectMemberDtoSchema = z.object({
  id: z.number(),
  projectId: z.number(),
  userId: z.number(),
  username: z.string(),
  nickname: z.string().nullable().optional(),
  realName: z.string().nullable().optional(),
  avatar: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  roleId: z.number(),
  roleName: z.string(),
  roleCode: z.string().nullable().optional(),
  joinedAt: z.string().optional(),
  joinTime: z.string().optional(), // backend field
  status: z.union([z.enum(['DISABLED', 'ACTIVE', 'LOCKED']), z.number()]).nullable().optional() // UserStatus @JsonValue 字符串，保留 number 兼容旧数据
})

export type ProjectMemberDto = z.infer<typeof ProjectMemberDtoSchema>

/**
 * Project Activity DTO Schema
 */
export const ProjectActivityDtoSchema = z.object({
  id: z.number(),
  projectId: z.number(),
  userId: z.number(),
  username: z.string(),
  userName: z.string().nullable().optional(),
  type: z.string(),
  content: z.string(),
  description: z.string().nullable().optional(),
  createdAt: z.string()
})

export type ProjectActivityDto = z.infer<typeof ProjectActivityDtoSchema>

/**
 * Project Statistics DTO Schema
 */
export const ProjectStatisticsDtoSchema = z.object({
  totalTasks: z.number().default(0),
  completedTasks: z.number().default(0),
  inProgressTasks: z.number().default(0),
  todoTasks: z.number().optional(),
  totalDocuments: z.number().default(0),
  totalMembers: z.number().default(0),
  completionRate: z.number().default(0),
  recentDocuments: z.number().optional()
})

export type ProjectStatisticsDto = z.infer<typeof ProjectStatisticsDtoSchema>

/**
 * Project Detail DTO Schema
 */
export const ProjectDetailDtoSchema = ProjectDtoSchema.extend({
  members: z.array(ProjectMemberDtoSchema).optional(),
  recentActivities: z.array(ProjectActivityDtoSchema).optional(),
  statistics: ProjectStatisticsDtoSchema.optional()
})

export type ProjectDetailDto = z.infer<typeof ProjectDetailDtoSchema>
