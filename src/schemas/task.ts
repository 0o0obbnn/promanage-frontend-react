import { z } from 'zod';

export const taskUserSchema = z.object({
  id: z.number(),
  name: z.string(),
  avatar: z.string().optional(),
  email: z.string().optional(),
});

export const subTaskSchema = z.object({
  id: z.number(),
  taskId: z.number(),
  title: z.string(),
  completed: z.boolean(),
  assignee: taskUserSchema.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const taskCommentSchema = z.object({
  id: z.number(),
  taskId: z.number(),
  content: z.string(),
  user: taskUserSchema,
  parentId: z.number().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const taskAttachmentSchema = z.object({
  id: z.number(),
  taskId: z.number(),
  name: z.string(),
  url: z.string(),
  size: z.number(),
  type: z.string(),
  uploadedBy: taskUserSchema,
  createdAt: z.string(),
});

export const taskActivitySchema = z.object({
  id: z.number(),
  taskId: z.number(),
  action: z.string(),
  description: z.string(),
  user: taskUserSchema,
  createdAt: z.string(),
});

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
  createdAt: z.string(),
  updatedAt: z.string(),
});
