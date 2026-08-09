import { readSubstantialChartString } from './chartString'

/** 地支六冲 */
export const BRANCH_LIU_CHONG: Record<string, string> = {
  子: '午',
  午: '子',
  丑: '未',
  未: '丑',
  寅: '申',
  申: '寅',
  卯: '酉',
  酉: '卯',
  辰: '戌',
  戌: '辰',
  巳: '亥',
  亥: '巳',
}

/** 地支六合 */
export const BRANCH_LIU_HE: Record<string, string> = {
  子: '丑',
  丑: '子',
  寅: '亥',
  亥: '寅',
  卯: '戌',
  戌: '卯',
  辰: '酉',
  酉: '辰',
  巳: '申',
  申: '巳',
  午: '未',
  未: '午',
}

/** 地支六害 */
export const BRANCH_LIU_HAI: Record<string, string> = {
  子: '未',
  未: '子',
  丑: '午',
  午: '丑',
  寅: '巳',
  巳: '寅',
  卯: '辰',
  辰: '卯',
  申: '亥',
  亥: '申',
  酉: '戌',
  戌: '酉',
}

/** 地支三合局之半合对（申子辰 / 寅午戌 / 巳酉丑 / 亥卯未） */
const BRANCH_BAN_HE_PAIRS: Array<[string, string]> = [
  ['申', '子'],
  ['子', '辰'],
  ['寅', '午'],
  ['午', '戌'],
  ['巳', '酉'],
  ['酉', '丑'],
  ['亥', '卯'],
  ['卯', '未'],
]

const BRANCH_BAN_HE_LOOKUP = new Set(
  BRANCH_BAN_HE_PAIRS.flatMap(([left, right]) => [`${left}${right}`, `${right}${left}`]),
)

/** 地支三合局 */
export const BRANCH_SAN_HE_SETS: Array<{ label: string; branches: [string, string, string] }> = [
  { label: '水局', branches: ['申', '子', '辰'] },
  { label: '火局', branches: ['寅', '午', '戌'] },
  { label: '金局', branches: ['巳', '酉', '丑'] },
  { label: '木局', branches: ['亥', '卯', '未'] },
]

export type BranchRelationKind = '六冲' | '六合'

const normalizePair = (left?: string, right?: string): [string, string] | undefined => {
  const a = readSubstantialChartString(left)
  const b = readSubstantialChartString(right)
  if (!a || !b) return undefined
  return [a, b]
}

export const areBanHeBranches = (left?: string, right?: string): boolean => {
  const pair = normalizePair(left, right)
  if (!pair || pair[0] === pair[1]) return false
  return BRANCH_BAN_HE_LOOKUP.has(`${pair[0]}${pair[1]}`)
}

export const areHaiBranches = (left?: string, right?: string): boolean => {
  const pair = normalizePair(left, right)
  if (!pair || pair[0] === pair[1]) return false
  return BRANCH_LIU_HAI[pair[0]] === pair[1]
}

/** 地支相刑对（含子卯、寅巳申环、丑戌未环；不含自刑） */
const BRANCH_XIANG_XING_PAIRS: Array<[string, string]> = [
  ['子', '卯'],
  ['寅', '巳'],
  ['巳', '申'],
  ['申', '寅'],
  ['丑', '戌'],
  ['戌', '未'],
  ['未', '丑'],
]

const BRANCH_XIANG_XING_LOOKUP = new Set(
  BRANCH_XIANG_XING_PAIRS.flatMap(([left, right]) => [`${left}${right}`, `${right}${left}`]),
)

/** 自刑地支 */
const BRANCH_ZI_XING = new Set(['辰', '午', '酉', '亥'])

/**
 * 两支是否相刑（含自刑：同支且属辰午酉亥）
 */
export const areXingBranches = (left?: string, right?: string): boolean => {
  const pair = normalizePair(left, right)
  if (!pair) return false
  if (pair[0] === pair[1]) return BRANCH_ZI_XING.has(pair[0])
  return BRANCH_XIANG_XING_LOOKUP.has(`${pair[0]}${pair[1]}`)
}

/** 三支是否恰成一局三合（须三支互异） */
export const findSanHeSet = (
  a?: string,
  b?: string,
  c?: string,
): { label: string; branches: [string, string, string] } | undefined => {
  const left = readSubstantialChartString(a)
  const mid = readSubstantialChartString(b)
  const right = readSubstantialChartString(c)
  if (!left || !mid || !right) return undefined
  const unique = new Set([left, mid, right])
  if (unique.size !== 3) return undefined
  return BRANCH_SAN_HE_SETS.find((item) => item.branches.every((branch) => unique.has(branch)))
}

export const relateBranches = (
  left?: string,
  right?: string,
): BranchRelationKind | undefined => {
  const pair = normalizePair(left, right)
  if (!pair) return undefined
  if (BRANCH_LIU_CHONG[pair[0]] === pair[1]) return '六冲'
  if (BRANCH_LIU_HE[pair[0]] === pair[1]) return '六合'
  return undefined
}
