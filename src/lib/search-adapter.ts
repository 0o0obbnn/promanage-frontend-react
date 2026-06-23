import type { SearchResultItem } from '@/types/search'
import type { SearchResultItemDto } from '@/schemas/search'

export function adaptSearchResultItem(dto: SearchResultItemDto): SearchResultItem {
  return {
    id: dto.id,
    type: dto.type,
    title: dto.title,
    content: dto.content ?? undefined,
    description: dto.description ?? undefined,
    url: dto.url,
    createdAt: dto.createdAt ?? dto.created_at ?? new Date().toISOString(),
    creator: dto.creator ?? undefined,
    highlight: dto.highlight ?? undefined
  }
}
