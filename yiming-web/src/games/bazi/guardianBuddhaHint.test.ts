import { describe, expect, it } from 'vitest'

import { buildBaziUnsetGuardianBuddhaHint, omitBlankBaziDecorFields } from './guardianBuddhaHint'

describe('buildBaziUnsetGuardianBuddhaHint', () => {
  it('requires unset/blank guardianBuddha to stay unset', () => {
    expect(buildBaziUnsetGuardianBuddhaHint({})).toMatch(/禁止编造本命佛/)
    expect(buildBaziUnsetGuardianBuddhaHint({ guardianBuddha: '' })).toMatch(/禁止编造本命佛/)
    expect(buildBaziUnsetGuardianBuddhaHint({ guardianBuddha: '—' })).toMatch(/禁止编造本命佛/)
    expect(buildBaziUnsetGuardianBuddhaHint({ chartData: { guardianBuddha: '·' } })).toMatch(
      /禁止编造本命佛/,
    )
  })

  it('returns empty when guardianBuddha is substantial', () => {
    expect(buildBaziUnsetGuardianBuddhaHint({ guardianBuddha: '文殊菩萨' })).toBe('')
    expect(buildBaziUnsetGuardianBuddhaHint({ chartData: { guardianBuddha: '文殊菩萨' } })).toBe('')
  })
})

describe('omitBlankBaziDecorFields', () => {
  it('strips nested blank guardianBuddha and empty personalityTraits', () => {
    const cleaned = omitBlankBaziDecorFields({
      dayMaster: '甲',
      guardianBuddha: '',
      personalityTraits: ['—', ''],
      chartData: {
        guardianBuddha: '·',
        personalityTraits: [],
        dayMaster: '甲',
      },
    })

    expect(cleaned).toEqual({
      dayMaster: '甲',
      chartData: { dayMaster: '甲' },
    })
  })

  it('keeps substantial decor fields', () => {
    expect(
      omitBlankBaziDecorFields({
        guardianBuddha: '文殊菩萨',
        personalityTraits: ['稳健'],
      }),
    ).toEqual({
      guardianBuddha: '文殊菩萨',
      personalityTraits: ['稳健'],
    })
  })
})
