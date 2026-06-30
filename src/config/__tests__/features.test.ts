import { describe, it, expect, vi } from 'vitest'
import { isFeatureEnabled, FEATURE_KEYS } from '../features'

describe('features', () => {
  it('FEATURE_KEYS contains known flags', () => {
    expect(FEATURE_KEYS).toContain('AI_DRAFT')
    expect(FEATURE_KEYS).toContain('ROADMAP')
  })

  it('returns false when env var unset (fail-safe default off)', () => {
    vi.stubEnv('VITE_FEATURE_AI_DRAFT', '')
    expect(isFeatureEnabled('AI_DRAFT')).toBe(false)
    vi.unstubAllEnvs()
  })

  it('returns true when env var is "true"', () => {
    vi.stubEnv('VITE_FEATURE_AI_DRAFT', 'true')
    expect(isFeatureEnabled('AI_DRAFT')).toBe(true)
    vi.unstubAllEnvs()
  })

  it('returns false when env var is "false"', () => {
    vi.stubEnv('VITE_FEATURE_AI_DRAFT', 'false')
    expect(isFeatureEnabled('AI_DRAFT')).toBe(false)
    vi.unstubAllEnvs()
  })
})
