/**
 * 搜索模块类型定义
 */

export const SearchType = {
  ALL: 'all',
  PROJECT: 'project',
  DOCUMENT: 'document',
  TASK: 'task',
  CHANGE: 'change'
} as const

export type SearchType = typeof SearchType[keyof typeof SearchType]

export interface SearchParams {
  keyword: string
  type?: SearchType
  scope?: string[]
  creatorId?: number
  startDate?: string
  endDate?: string
  page?: number
  pageSize?: number
}

export interface SearchResultItem {
  id: number
  type: SearchType
  title: string
  content?: string
  description?: string
  url: string
  createdAt: string
  creator?: {
    id: number
    name: string
    avatar?: string
  }
  highlight?: {
    title?: string
    content?: string
  }
}

export interface SearchResult {
  total: number
  list: SearchResultItem[]
  page: number
  pageSize: number
}

export interface SearchSuggestion {
  id: number
  type: SearchType
  title: string
  url: string
}
