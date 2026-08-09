import { describe, expect, it } from 'vitest'
import { careerFamilies, matchCareerFamilies } from './careerDestinyCatalog'

describe('career destiny catalog', () => {
  it('covers a broad occupation universe with a complete advancement path', () => {
    expect(careerFamilies).toHaveLength(15)
    expect(careerFamilies.reduce((sum, family) => sum + family.roles.length, 0)).toBeGreaterThanOrEqual(100)
    expect(careerFamilies.every((family) => family.path.length === 4)).toBe(true)
  })

  it('matches every family from deterministic career dimensions', () => {
    const matches = matchCareerFamilies([
      { key: 'creative', label: '创意能力', score: 82 },
      { key: 'execution', label: '执行能力', score: 68 },
      { key: 'analysis', label: '分析能力', score: 78 },
      { key: 'technical', label: '技术能力', score: 72 },
      { key: 'communication', label: '沟通能力', score: 85 },
      { key: 'leadership', label: '领导能力', score: 65 },
    ])
    expect(matches).toHaveLength(careerFamilies.length)
    expect(matches.every((item) => item.score >= 45 && item.score <= 95)).toBe(true)
    expect(matches[0].omen.length).toBeGreaterThan(0)
  })
})
