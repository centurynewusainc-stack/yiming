import { describe, expect, it } from 'vitest'

import { formatFollowUpKnowledgeHintBody, formatFollowUpMisreadingSuffix } from './followUpMisreadingHint'

describe('formatFollowUpMisreadingSuffix', () => {
  it('returns empty for blank input', () => {
    expect(formatFollowUpMisreadingSuffix('')).toBe('')
    expect(formatFollowUpMisreadingSuffix('   ')).toBe('')
  })

  it('prefixes compact misreading text and truncates long copy', () => {
    expect(formatFollowUpMisreadingSuffix('  不要恐吓  ')).toBe('；避免误判：不要恐吓')
    const long = 'x'.repeat(100)
    const suffix = formatFollowUpMisreadingSuffix(long)
    expect(suffix.startsWith('；避免误判：')).toBe(true)
    expect(suffix.endsWith('…')).toBe(true)
    expect(suffix.length).toBe('；避免误判：'.length + 80 + 1)
  })
})

describe('formatFollowUpKnowledgeHintBody', () => {
  it('uses topic title instead of slug', () => {
    expect(formatFollowUpKnowledgeHintBody('应期观察窗口', '先看窗口再推进')).toBe(
      '知识提示（应期观察窗口）：先看窗口再推进',
    )
  })
})
