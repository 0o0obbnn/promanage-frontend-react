import { describe, it, expect } from 'vitest'
import { adaptSearchResultItem } from '../search-adapter'

describe('Search Adapter', () => {
  it('should adapt search result item correctly', () => {
    const rawDto = {
      id: 1,
      type: 'project' as const,
      title: 'Test Project',
      content: 'This is a test project',
      description: 'A description',
      url: '/projects/1',
      created_at: '2026-06-23T14:00:00Z',
      creator: {
        id: 12,
        name: 'John Doe'
      }
    }
    const adapted = adaptSearchResultItem(rawDto)
    expect(adapted.id).toBe(1)
    expect(adapted.type).toBe('project')
    expect(adapted.createdAt).toBe('2026-06-23T14:00:00Z')
    expect(adapted.creator?.name).toBe('John Doe')
  })
})
