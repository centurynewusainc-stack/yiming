import { describe, expect, it } from 'vitest'
import { findBaziDayMonthRelation } from '../bazi/engine/dayMonthRelation'
import { findBaziKongWang } from '../bazi/engine/kongWang'
import { findLiuyaoDayHai } from '../liuyao/dayHai'
import { findLiuyaoHuaJinTui } from '../liuyao/huaJinTui'
import {
  readChartString,
  readSubstantialChartString,
  readGanZhiParts,
  readYaoBranches,
  readNamedPillarBranch,
  readNamedDayGanZhi,
} from './chartString'
import { areHaiBranches, areXingBranches, relateBranches } from './earthlyBranchRelations'
import { resolveXunShou } from './xunKong'
import { getWuxing } from '../../utils/ganzhiUtils'

describe('shared chart string gates', () => {
  it('treats blank shells as missing', () => {
    expect(readChartString('')).toBeUndefined()
    expect(readChartString('   ')).toBeUndefined()
    expect(readChartString('午')).toBe('午')
    expect(readChartString(' 子 ')).toBe('子')
    expect(readSubstantialChartString('—')).toBeUndefined()
    expect(readSubstantialChartString('·')).toBeUndefined()
    expect(readSubstantialChartString('（）')).toBeUndefined()
    expect(readSubstantialChartString(' 考试 ')).toBe('考试')
    expect(readGanZhiParts('')).toBeUndefined()
    expect(readGanZhiParts(' 甲 ')).toBeUndefined()
    expect(readGanZhiParts('——')).toBeUndefined()
    expect(readGanZhiParts(' 甲子 ')).toEqual({ ganZhi: '甲子', stem: '甲', branch: '子' })
    expect(readYaoBranches(['子', '丑', '寅', '卯', '辰', '  '])).toBeUndefined()
    expect(readYaoBranches(['子', '丑', '寅', '卯', '辰', '—'])).toBeUndefined()
    expect(readYaoBranches(['子', '丑', '寅', '卯', '辰', '巳'])).toEqual([
      '子',
      '丑',
      '寅',
      '卯',
      '辰',
      '巳',
    ])
  })

  it('does not default blank ganZhi to 土', () => {
    expect(getWuxing('')).toBe('')
    expect(getWuxing('   ')).toBe('')
    expect(getWuxing('—')).toBe('')
    expect(getWuxing('·')).toBe('')
    expect(getWuxing('xyz')).toBe('')
    expect(getWuxing(' 子 ')).toBe('水')
  })

  it('ignores blank shells in branch relations', () => {
    expect(relateBranches('  ', '午')).toBeUndefined()
    expect(relateBranches('—', '午')).toBeUndefined()
    expect(areHaiBranches('子', '   ')).toBe(false)
    expect(areHaiBranches('—', '未')).toBe(false)
    expect(areXingBranches('  ', '  ')).toBe(false)
    expect(areXingBranches('·', '卯')).toBe(false)
  })

  it('trims day gan zhi before resolving xun shou', () => {
    expect(resolveXunShou(' 甲子 ')).toBe('甲子')
    expect(resolveXunShou('   ')).toBeUndefined()
    expect(resolveXunShou('甲')).toBeUndefined()
  })

  it('reads named pillars without blank shells', () => {
    const data = {
      fourPillars: {
        year: { stem: '甲', branch: '子' },
        month: { stem: '丙', branch: '  ' },
        day: { stem: ' 戊 ', branch: ' 午 ' },
        hour: { stem: '庚', branch: '申' },
      },
    }
    expect(readNamedPillarBranch(data, 'day')).toBe('午')
    expect(readNamedPillarBranch(data, 'month')).toBeUndefined()
    expect(readNamedDayGanZhi(data)).toBe('戊午')
    expect(
      readNamedDayGanZhi({
        fourPillars: { day: { stem: '  ', branch: '午' } },
      }),
    ).toBeUndefined()
    expect(readNamedPillarBranch({ fourPillars: { day: { stem: '戊', branch: '—' } } }, 'day')).toBeUndefined()
    expect(
      readNamedDayGanZhi({
        fourPillars: { day: { stem: '—', branch: '午' } },
      }),
    ).toBeUndefined()
    expect(readNamedDayGanZhi({ pillars: { day: '——' } })).toBeUndefined()
  })

  it('returns trimmed branches from bazi and liuyao finders', () => {
    const dayMonth = findBaziDayMonthRelation({ dayBranch: ' 午 ', monthBranch: ' 子 ' })
    expect(dayMonth).toEqual({ kind: '六冲', dayBranch: '午', monthBranch: '子' })

    const dayHai = findLiuyaoDayHai({
      dayBranch: ' 未 ',
      worldYao: 1,
      yaoBranches: [' 子 ', '丑', '寅', '卯', '辰', '巳'],
    })
    expect(dayHai).toMatchObject({ dayBranch: '未', yaoBranch: '子', role: '世爻' })

    expect(
      findBaziKongWang({
        dayGanZhi: '甲子',
        monthBranch: '   ',
        hourBranch: ' 戌 ',
      }),
    ).toMatchObject({ pillar: 'hour', branch: '戌' })

    expect(
      findLiuyaoHuaJinTui({
        movingLines: [1],
        changedRelations: [{ yaoPosition: 1, originalBranch: ' 亥 ', changedBranch: ' 子 ' }],
      }),
    ).toMatchObject({ kind: '化进', originalBranch: '亥', changedBranch: '子' })
  })
})
