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
    creator: dto.creator
      ? { id: dto.creator.id, name: dto.creator.name, avatar: dto.creator.avatar ?? undefined }
      : undefined,
    highlight: dto.highlight
      ? { title: dto.highlight.title ?? undefined, content: dto.highlight.content ?? undefined }
      : undefined
  }
}
