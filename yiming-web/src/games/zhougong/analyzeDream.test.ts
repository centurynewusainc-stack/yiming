import { describe, expect, it } from 'vitest'

import { hasValidDreamChartSignal } from './dreamAnchor'
import { analyzeDream } from './logic'

describe('analyzeDream', () => {
  it('returns an empty shell for blank or punctuation-only dreams', () => {
    for (const dreamText of ['', '   ', '————', '····', '———']) {
      const result = analyzeDream(dreamText)
      expect(result.keywords).toEqual([])
      expect(result.categories).toEqual([])
      expect(result.symbolism).toEqual([])
      expect(result.fortune).toBe('')
      expect(result.dreamDescription).toBe('')
      expect(hasValidDreamChartSignal(result)).toBe(false)
    }
  })

  it('still extracts keywords for substantial dream text', () => {
    const result = analyzeDream('梦到考试迟到，心里很着急')
    expect(result.keywords).toContain('考试')
    expect(result.dreamDescription).toContain('考试')
    expect(hasValidDreamChartSignal(result)).toBe(true)
  })
})
