import { describe, expect, it } from 'vitest'

import {
  asConsultationCategory,
  asConsultationMethod,
  categoryFromLabel,
  categoryLabel,
  categoryLabelOrNull,
  displayMethodLabel,
  methodLabelOrNull,
} from './reportTemplate'

describe('categoryLabel', () => {
  it('maps known consultation categories and rejects unknown values', () => {
    expect(categoryLabel('dream')).toBe('梦境解析')
    expect(categoryLabel('family')).toBe('家庭事务')
    expect(categoryLabel('career')).toBe('事业发展')
    expect(categoryLabel('wealth')).toBe('财富规划')
    expect(categoryLabel('fortune')).toBe('综合运势')
    expect(categoryLabelOrNull('relationship')).toBe('感情关系')
    expect(categoryLabelOrNull('unknown')).toBeNull()
    expect(categoryLabelOrNull(null)).toBeNull()
    expect(asConsultationCategory('wealth')).toBe('wealth')
    expect(asConsultationCategory('unknown')).toBeNull()
    expect(categoryFromLabel('感情关系')).toBe('relationship')
    expect(categoryFromLabel('未知议题')).toBeNull()
  })

  it('normalizes method slug and display labels for cloud records', () => {
    expect(asConsultationMethod('liuyao')).toBe('liuyao')
    expect(asConsultationMethod('未知方法')).toBeNull()
    expect(asConsultationMethod('六爻占问')).toBe('liuyao')
    expect(asConsultationMethod('手相分析')).toBe('palmistry')
    expect(asConsultationMethod('解梦')).toBe('zhougong')
    expect(methodLabelOrNull('qimen')).toBe('奇门决策')
    expect(displayMethodLabel('liuyao')).toBe('六爻占问')
    expect(displayMethodLabel('六爻占问')).toBe('六爻占问')
    expect(displayMethodLabel('')).toBe('未知方法')
    expect(displayMethodLabel('custom-backend')).toBe('custom-backend')
  })
})
