import { z } from 'zod'

/**
 * 搜索结果项 DTO 校验 Schema
 */
export const SearchResultItemDtoSchema = z.object({
  id: z.number(),
  type: z.enum(['all', 'project', 'document', 'task', 'change']),
  title: z.string(),
  content: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  url: z.string(),
  createdAt: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  creator: z.object({
    id: z.number(),
    name: z.string(),
    avatar: z.string().nullable().optional()
  }).nullable().optional(),
  highlight: z.object({
    title: z.string().nullable().optional(),
    content: z.string().nullable().optional()
  }).nullable().optional()
})

export type SearchResultItemDto = z.infer<typeof SearchResultItemDtoSchema>

/**
 * 搜索建议 DTO 校验 Schema
 */
export const SearchSuggestionDtoSchema = z.object({
  id: z.number(),
  type: z.enum(['all', 'project', 'document', 'task', 'change']),
  title: z.string(),
  url: z.string()
})

export type SearchSuggestionDto = z.infer<typeof SearchSuggestionDtoSchema>
