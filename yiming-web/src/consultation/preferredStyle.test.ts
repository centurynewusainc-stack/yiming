import { describe, expect, it } from 'vitest'

import { preferredStyleLabel, preferredStylePromptHint } from './preferredStyle'

describe('preferredStyleLabel', () => {
  it('maps known styles and defaults to professional clarity', () => {
    expect(preferredStyleLabel('gentle')).toBe('温和安抚')
    expect(preferredStyleLabel('deep')).toBe('深入分析')
    expect(preferredStyleLabel('professional')).toBe('专业清晰')
    expect(preferredStyleLabel(undefined)).toBe('专业清晰')
  })

  it('builds consultation-aligned prompt hints', () => {
    expect(preferredStylePromptHint('gentle')).toMatch(/温和安抚/)
    expect(preferredStylePromptHint('deep')).toMatch(/深入分析/)
    expect(preferredStylePromptHint('professional')).toMatch(/专业清晰/)
  })
})
