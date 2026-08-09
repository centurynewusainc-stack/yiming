import { describe, expect, it } from 'vitest'

import { requireSubstantialAnalysisText } from './service'

describe('requireSubstantialAnalysisText', () => {
  it('rejects blank and punctuation-only shells', () => {
    expect(() => requireSubstantialAnalysisText('   ', 'empty')).toThrow('empty')
    expect(() => requireSubstantialAnalysisText('— · —', 'empty')).toThrow('empty')
    expect(() => requireSubstantialAnalysisText(null, 'empty')).toThrow('empty')
  })

  it('returns trimmed substantial prose', () => {
    expect(requireSubstantialAnalysisText('  先稳住节奏再验证。  ', 'empty')).toBe(
      '先稳住节奏再验证。',
    )
  })
})
