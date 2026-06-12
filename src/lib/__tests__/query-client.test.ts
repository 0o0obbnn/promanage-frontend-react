import { describe, it, expect, vi } from 'vitest'
import { createAppQueryClient } from '../query-client'

vi.mock('sonner', () => ({
  toast: { error: vi.fn() },
}))

describe('createAppQueryClient', () => {
  it('returns a QueryClient with retry: false', () => {
    const qc = createAppQueryClient()
    expect(qc.getDefaultOptions().queries?.retry).toBe(false)
  })

  it('returns a QueryClient with refetchOnWindowFocus: false', () => {
    const qc = createAppQueryClient()
    expect(qc.getDefaultOptions().queries?.refetchOnWindowFocus).toBe(false)
  })

  it('returns a QueryClient with staleTime > 0', () => {
    const qc = createAppQueryClient()
    expect((qc.getDefaultOptions().queries?.staleTime ?? 0) > 0).toBe(true)
  })
})
