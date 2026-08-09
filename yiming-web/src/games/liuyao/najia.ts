/**
 * 纳甲地支：内卦三支 + 外卦三支（初爻→上爻）
 */
import { readSubstantialChartString } from '../shared/chartString'

const TRIGRAM_BRANCHES: Record<string, { inner: string[]; outer: string[] }> = {
  乾: { inner: ['子', '寅', '辰'], outer: ['午', '申', '戌'] },
  坤: { inner: ['未', '巳', '卯'], outer: ['丑', '亥', '酉'] },
  震: { inner: ['子', '寅', '辰'], outer: ['午', '申', '戌'] },
  巽: { inner: ['丑', '亥', '酉'], outer: ['未', '巳', '卯'] },
  坎: { inner: ['寅', '辰', '午'], outer: ['申', '戌', '子'] },
  离: { inner: ['卯', '丑', '亥'], outer: ['酉', '未', '巳'] },
  艮: { inner: ['辰', '午', '申'], outer: ['戌', '子', '寅'] },
  兑: { inner: ['巳', '卯', '丑'], outer: ['亥', '酉', '未'] },
}

const CHAR_TO_TRIGRAM: Record<string, string> = {
  天: '乾',
  乾: '乾',
  地: '坤',
  坤: '坤',
  水: '坎',
  坎: '坎',
  火: '离',
  离: '离',
  雷: '震',
  震: '震',
  风: '巽',
  巽: '巽',
  山: '艮',
  艮: '艮',
  泽: '兑',
  兑: '兑',
}

const PURE_NAME_TO_TRIGRAM: Record<string, string> = {
  乾为天: '乾',
  坤为地: '坤',
  震为雷: '震',
  巽为风: '巽',
  坎为水: '坎',
  离为火: '离',
  艮为山: '艮',
  兑为泽: '兑',
}

export const resolveTrigrams = (hexagramName: string): { lower: string; upper: string } => {
  const normalized = readSubstantialChartString(hexagramName)
  if (!normalized) {
    throw new Error(`Unable to resolve trigrams for hexagram: ${hexagramName}`)
  }

  const pure = PURE_NAME_TO_TRIGRAM[normalized]
  if (pure) {
    return { lower: pure, upper: pure }
  }

  // 形如「天地否」「水雷屯」「火泽睽」：前两字为上/下卦象
  if (normalized.length >= 2) {
    const upper = CHAR_TO_TRIGRAM[normalized[0]]
    const lower = CHAR_TO_TRIGRAM[normalized[1]]
    if (upper && lower) {
      return { lower, upper }
    }
  }

  throw new Error(`Unable to resolve trigrams for hexagram: ${hexagramName}`)
}

export const getYaoBranchesForHexagram = (hexagramName: string): string[] => {
  const { lower, upper } = resolveTrigrams(hexagramName)
  const lowerBranches = TRIGRAM_BRANCHES[lower]
  const upperBranches = TRIGRAM_BRANCHES[upper]
  return [...lowerBranches.inner, ...upperBranches.outer]
}

/** @deprecated use getYaoBranchesForHexagram */
export const getPureHexagramYaoBranches = (hexagramName: string): string[] | null => {
  try {
    return getYaoBranchesForHexagram(hexagramName)
  } catch {
    return null
  }
}
