import { describe, expect, it } from 'vitest'

import { inferGameConsultationCategory } from './inferGameCategory'

describe('inferGameConsultationCategory', () => {
  it('maps question keywords to consultation categories', () => {
    expect(inferGameConsultationCategory('梦见考试迟到')).toBe('dream')
    expect(inferGameConsultationCategory('和前任还有机会复合吗')).toBe('relationship')
    expect(inferGameConsultationCategory('这次跳槽合适吗')).toBe('career')
    expect(inferGameConsultationCategory('创业方向该怎么选')).toBe('career')
    expect(inferGameConsultationCategory('这笔投资收益还能跟吗')).toBe('wealth')
    expect(inferGameConsultationCategory('这个投资项目的出手时机怎么定')).toBe('wealth')
    expect(inferGameConsultationCategory('这笔合伙生意能不能做')).toBe('wealth')
    expect(inferGameConsultationCategory('和父母沟通居住安排')).toBe('family')
    expect(inferGameConsultationCategory('最近整体节奏如何')).toBe('fortune')
    expect(inferGameConsultationCategory('')).toBe('fortune')
  })
})
