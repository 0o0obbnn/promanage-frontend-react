import { z } from 'zod';

export const taskUserSchema = z.object({
  id: z.number(),
  name: z.string(),
  avatar: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
});

export const subTaskDtoSchema = z.object({
  id: z.number(),
  taskId: z.number().nullable().optional(),
  title: z.string(),
  completed: z.union([z.boolean(), z.number()]).nullable().optional().transform(val => typeof val === 'number' ? val === 1 : !!val),
  assignee: taskUserSchema.nullable().optional(),
  createdAt: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
  createTime: z.string().nullable().optional(),
  updateTime: z.string().nullable().optional(),
});

export const taskCommentDtoSchema = z.object({
  id: z.number(),
  taskId: z.number(),
  content: z.string(),
  user: taskUserSchema,
  parentId: z.number().nullable().optional(),
  createdAt: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
  createTime: z.string().nullable().optional(),
  updateTime: z.string().nullable().optional(),
});

export const taskAttachmentDtoSchema = z.object({
  id: z.number(),
  taskId: z.number(),
  name: z.string(),
  url: z.string(),
  size: z.number(),
  type: z.string(),
  uploadedBy: taskUserSchema,
  createdAt: z.string().nullable().optional(),
  createTime: z.string().nullable().optional(),
});

export const taskActivityDtoSchema = z.object({
  id: z.number(),
  taskId: z.number(),
  action: z.string(),
  description: z.string().nullable().optional(),
  user: taskUserSchema,
  createdAt: z.string().nullable().optional(),
  createTime: z.string().nullable().optional(),
});

export const taskDtoSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().nullable().optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'TESTING', 'DONE', 'CANCELLED', 'BLOCKED', 'CLOSED']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).nullable().optional(),
  assignee: taskUserSchema.nullable().optional(),
  assigneeId: z.number().nullable().optional(),
  reporter: taskUserSchema.nullable().optional(),
  reporterId: z.number().nullable().optional(),
  projectId: z.number(),
  projectName: z.string().nullable().optional(),
  parentId: z.number().nullable().optional(),
  parentTaskId: z.number().nullable().optional(),
  tags: z.union([z.string(), z.array(z.string())]).nullable().optional(),
  labels: z.array(z.string()).nullable().optional(),
  dueDate: z.string().nullable().optional(),
  startDate: z.string().nullable().optional(),
  estimatedHours: z.number().nullable().optional(),
  actualHours: z.number().nullable().optional(),
  progress: z.number().nullable().optional().default(0),
  subtaskCount: z.number().nullable().optional().default(0),
  completedSubtasks: z.number().nullable().optional().default(0),
  attachmentCount: z.number().nullable().optional().default(0),
  commentCount: z.number().nullable().optional().default(0),
  createdAt: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
  createTime: z.string().nullable().optional(),
  updateTime: z.string().nullable().optional(),
  dependencies: z.array(z.any()).nullable().optional(),
});

// Domain task schema for validating adapted domain objects (used inside frontend components/tests)
export const taskSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().optional(),
  status: z.union([
    z.literal('TODO'),
    z.literal('IN_PROGRESS'),
    z.literal('TESTING'),
    z.literal('DONE'),
    z.literal('CANCELLED'),
    z.literal('BLOCKED'),
    z.literal('CLOSED')
  ]),
  priority: z.union([
    z.literal('LOW'),
    z.literal('MEDIUM'),
    z.literal('HIGH'),
    z.literal('URGENT')
  ]),
  assignee: taskUserSchema.optional(),
  reporter: taskUserSchema.optional(),
  projectId: z.number(),
  projectName: z.string().optional(),
  parentId: z.number().optional(),
  tags: z.array(z.string()).optional(),
  dueDate: z.string().optional(),
  startDate: z.string().optional(),
  estimatedHours: z.number().optional(),
  actualHours: z.number().optional(),
  progress: z.number().default(0),
  completed: z.boolean().default(false),
  subtaskCount: z.number().default(0),
  completedSubtasks: z.number().default(0),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  dependencies: z.array(z.any()).optional(),
});
