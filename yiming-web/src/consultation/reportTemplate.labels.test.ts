import { describe, expect, it } from 'vitest'

import {
  categoryFromLabel,
  displayMethodLabel,
  methodFromLabel,
} from './reportTemplate'

describe('reportTemplate label helpers', () => {
  it('rejects punctuation-only method and category labels', () => {
    expect(methodFromLabel('————')).toBeNull()
    expect(methodFromLabel('...')).toBeNull()
    expect(categoryFromLabel('————')).toBeNull()
    expect(displayMethodLabel('————')).toBe('未知方法')
    expect(displayMethodLabel('   ')).toBe('未知方法')
  })

  it('still resolves known method and category labels', () => {
    expect(methodFromLabel('八字命盘')).toBe('bazi')
    expect(methodFromLabel('八字')).toBe('bazi')
    expect(methodFromLabel('bazi')).toBeNull()
    expect(displayMethodLabel('bazi')).toBe('八字命盘')
    expect(displayMethodLabel('六爻占问')).toBe('六爻占问')
    expect(categoryFromLabel('感情关系')).toBe('relationship')
  })
})
