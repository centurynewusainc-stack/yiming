import { readGanZhiParts, readSubstantialChartString } from '../shared/chartString'

export type SixSpiritName = '青龙' | '朱雀' | '勾陈' | '螣蛇' | '白虎' | '玄武'

const SIX_SPIRITS: SixSpiritName[] = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武']

/** 日干 → 初爻所起六神 */
const DAY_STEM_START_INDEX: Record<string, number> = {
  甲: 0,
  乙: 0,
  丙: 1,
  丁: 1,
  戊: 2,
  己: 3,
  庚: 4,
  辛: 4,
  壬: 5,
  癸: 5,
}

/**
 * 按日干定六神（初爻→上爻）。
 * 第二参数保留 dayBranch 仅为调用兼容，排布只依赖日干。
 */
export const getSixSpiritsForDayBranch = (dayBranch: string, dayStem: string): SixSpiritName[] => {
  const branch = readSubstantialChartString(dayBranch)
  const stem = readSubstantialChartString(dayStem)
  if (!branch) throw new Error('dayBranch is required')
  if (!stem || !(stem in DAY_STEM_START_INDEX)) {
    throw new Error(`Invalid day stem for six spirits: ${dayStem}`)
  }

  const start = DAY_STEM_START_INDEX[stem]
  return Array.from({ length: 6 }, (_, index) => SIX_SPIRITS[(start + index) % 6])
}

export const getSixSpiritsForDayGanZhi = (dayGanZhi: string): SixSpiritName[] => {
  const parts = readGanZhiParts(dayGanZhi)
  if (!parts) throw new Error(`Invalid day ganZhi: ${dayGanZhi}`)
  return getSixSpiritsForDayBranch(parts.branch, parts.stem)
}

/** 与 reportTemplate / 知识选题对齐：至少一条实质六神标签（拒空白/仅标点） */
export const hasValidSixSpiritStrings = (items: unknown): boolean =>
  Array.isArray(items) && items.some((item) => Boolean(readSubstantialChartString(item)))
