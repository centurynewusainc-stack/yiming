import { describe, expect, it } from 'vitest'

import { getYaoBranchesForHexagram } from './najia'
import { HEXAGRAM_NAMES } from './logic'

describe('liuyao najia for all hexagrams', () => {
  it('returns six branches for every named hexagram', () => {
    for (const name of HEXAGRAM_NAMES) {
      const branches = getYaoBranchesForHexagram(name)
      expect(branches).toHaveLength(6)
      for (const branch of branches) {
        expect(branch).toMatch(/^[子丑寅卯辰巳午未申酉戌亥]$/)
      }
    }
  })

  it('keeps pure qian/kun sequences', () => {
    expect(getYaoBranchesForHexagram('乾为天')).toEqual(['子', '寅', '辰', '午', '申', '戌'])
    expect(getYaoBranchesForHexagram('坤为地')).toEqual(['未', '巳', '卯', '丑', '亥', '酉'])
  })

  it('composes inner/outer trigrams for mixed hexagrams', () => {
    // 天地否：上乾下坤 -> 坤内 + 乾外
    expect(getYaoBranchesForHexagram('天地否')).toEqual(['未', '巳', '卯', '午', '申', '戌'])
  })

  it('trims hexagram name shells and rejects blanks', () => {
    expect(getYaoBranchesForHexagram(' 乾为天 ')).toEqual(['子', '寅', '辰', '午', '申', '戌'])
    expect(getYaoBranchesForHexagram(' 天地否 ')).toEqual(['未', '巳', '卯', '午', '申', '戌'])
    expect(() => getYaoBranchesForHexagram('   ')).toThrow(/Unable to resolve trigrams/)
  })
})
