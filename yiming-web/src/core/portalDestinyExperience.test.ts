import { describe, expect, it } from 'vitest'
import { publicPreviewBirthProfile } from './publicPreviewCase'
import { buildPortalDestinyExperience, calculateZodiacCompatibility } from './portalDestinyExperience'

describe('portal destiny experience', () => {
  it('uses the sourced Einstein LMT instant for every default portal', () => {
    const result = buildPortalDestinyExperience(null, new Date('2026-08-07T00:00:00.000Z'))
    expect(result.reading.subjectName).toBe('阿尔伯特·爱因斯坦')
    expect(result.astrology?.resolvedUtc).toBe('1879-03-14T10:50:00.000Z')
    expect(result.astrology?.sun.sign).toBe('双鱼')
    expect(result.domains).toHaveLength(6)
    expect(result.annual.find((item) => item.year === 2026)?.scores).toHaveLength(5)
    expect(result.abilities).toHaveLength(6)
    expect(result.careerMatches).toHaveLength(3)
  })

  it('keeps the public case identity when a reviewed birth profile is supplied', () => {
    const result = buildPortalDestinyExperience(
      publicPreviewBirthProfile,
      new Date('2026-08-07T00:00:00.000Z'),
      '阿尔伯特·爱因斯坦',
    )

    expect(result.reading.subjectName).toBe('阿尔伯特·爱因斯坦')
    expect(result.reading.birthDate).toBe('1879-03-14')
    expect(result.astrology?.resolvedUtc).toBe('1879-03-14T10:50:00.000Z')
  })

  it('calculates zodiac matching symmetrically from the two selected signs', () => {
    const left = calculateZodiacCompatibility('天秤', '双子')
    const right = calculateZodiacCompatibility('双子', '天秤')
    expect(left.score).toBe(right.score)
    expect(left.score).toBeGreaterThan(80)
    expect(left.left.name).toBe('天秤')
    expect(left.right.name).toBe('双子')
  })
})
