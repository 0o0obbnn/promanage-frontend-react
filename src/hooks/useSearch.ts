import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import * as searchApi from '@/api/modules/search'
import type { SearchParams, SearchResult, SearchSuggestion } from '@/types/search'
import { SearchResultItemDtoSchema, SearchSuggestionDtoSchema } from '@/schemas/search'
import { adaptSearchResultItem } from '@/lib/search-adapter'

const SearchResultEnvelopeSchema = z.object({
  total: z.number(),
  list: z.array(SearchResultItemDtoSchema),
  page: z.number().optional().default(1),
  pageSize: z.number().optional().default(10)
})

export function useSearch(params: SearchParams, enabled = true) {
  return useQuery({
    queryKey: ['search', params],
    queryFn: async (): Promise<SearchResult> => {
      const raw = await searchApi.search(params)
      const parsed = SearchResultEnvelopeSchema.parse(raw)
      return {
        total: parsed.total,
        page: parsed.page,
        pageSize: parsed.pageSize,
        list: parsed.list.map(adaptSearchResultItem)
      }
    },
    enabled: enabled && !!params.keyword.trim(),
    placeholderData: (prev) => prev
  })
}

export function useSearchSuggestions(keyword: string, enabled = true) {
  return useQuery({
    queryKey: ['search-suggestions', keyword],
    queryFn: async (): Promise<SearchSuggestion[]> => {
      const raw = await searchApi.getSearchSuggestions(keyword)
      const parsed = z.array(SearchSuggestionDtoSchema).parse(raw)
      return parsed
    },
    enabled: enabled && keyword.trim().length >= 2,
    placeholderData: (prev) => prev
  })
}
