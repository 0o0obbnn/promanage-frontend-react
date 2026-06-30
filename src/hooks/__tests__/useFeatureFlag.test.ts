import { describe, it, expect } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useFeatureFlag } from '../useFeatureFlag'

describe('useFeatureFlag', () => {
  it('returns boolean for given key', () => {
    const { result } = renderHook(() => useFeatureFlag('AI_DRAFT'))
    expect(typeof result.current).toBe('boolean')
  })
})
