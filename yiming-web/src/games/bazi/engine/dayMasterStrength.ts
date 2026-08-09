import { getWuxing } from '../../../utils/ganzhiUtils'
import type { FourPillars } from '../types'
import { deriveDayMasterRoots } from './dayMasterRoots'
import { getTwelveStage } from './twelveStages'
import { readSubstantialChartString } from '../../shared/chartString'

export type StrengthLabel = '偏强' | '偏弱' | '趋于平衡'

const STRENGTH_LABELS: StrengthLabel[] = ['偏强', '偏弱', '趋于平衡']

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const parseStrengthLabel = (label: unknown): StrengthLabel | null => {
  if (typeof label !== 'string') return null
  const trimmed = label.trim()
  return STRENGTH_LABELS.includes(trimmed as StrengthLabel) ? (trimmed as StrengthLabel) : null
}

/** 空壳 dayMasterStrength（{} / 空白或非法 label）不算有效强弱信号 */
export const hasValidDayMasterStrengthSignal = (strength: unknown): boolean =>
  parseStrengthLabel(isRecord(strength) ? strength.label : null) !== null

export const readDayMasterStrengthLabel = (strength: unknown): StrengthLabel | null =>
  parseStrengthLabel(isRecord(strength) ? strength.label : null)

export const readDayMasterStrengthEvidence = (strength: unknown): string[] => {
  if (!hasValidDayMasterStrengthSignal(strength) || !isRecord(strength)) return []
  if (!Array.isArray(strength.evidence)) return []
  return strength.evidence
    .map((item) => readSubstantialChartString(item))
    .filter((item): item is string => Boolean(item))
}

export type DayMasterStrengthAssessment = {
  label: StrengthLabel
  score: number
  method: 'heuristic-v1'
  evidence: string[]
}

const GENERATES: Record<string, string> = {
  木: '火',
  火: '土',
  土: '金',
  金: '水',
  水: '木',
}

const CONTROLS: Record<string, string> = {
  木: '土',
  火: '金',
  土: '水',
  金: '木',
  水: '火',
}

export const assessDayMasterStrength = (fourPillars: FourPillars): DayMasterStrengthAssessment => {
  const dayMaster = readSubstantialChartString(fourPillars.day.stem)
  const monthBranch = readSubstantialChartString(fourPillars.month.branch)
  if (!dayMaster || !monthBranch) {
    return {
      label: '趋于平衡',
      score: 0,
      method: 'heuristic-v1',
      evidence: ['四柱日主或月支不完整，暂不评估强弱'],
    }
  }

  const dayElement = getWuxing(dayMaster)
  const monthElement = getWuxing(monthBranch)
  if (!dayElement || !monthElement) {
    return {
      label: '趋于平衡',
      score: 0,
      method: 'heuristic-v1',
      evidence: ['四柱日主或月支无法识别五行，暂不评估强弱'],
    }
  }

  const roots = deriveDayMasterRoots(fourPillars)
  const monthStage = getTwelveStage(dayMaster, monthBranch)
  const evidence: string[] = []
  let score = 0

  if (monthElement === dayElement) {
    score += 2
    evidence.push(`月令${monthBranch}与日主同气`)
  } else if (GENERATES[monthElement] === dayElement) {
    score += 2
    evidence.push(`月令${monthBranch}生扶日主`)
  } else if (CONTROLS[monthElement] === dayElement) {
    score -= 2
    evidence.push(`月令${monthBranch}克制日主`)
  } else if (GENERATES[dayElement] === monthElement) {
    score -= 1
    evidence.push(`月令对日主有泄耗`)
  }

  if (roots.hasRoot) {
    score += roots.rootedPillars.length >= 2 ? 2 : 1
    evidence.push(`日主通根于${roots.rootedPillars.join('、')}`)
  } else {
    score -= 1
    evidence.push('日主在地支未见通根')
  }

  if (monthStage === '临官' || monthStage === '帝旺' || monthStage === '长生') {
    score += 1
    evidence.push(`月令十二长生为${monthStage}`)
  } else if (monthStage === '死' || monthStage === '墓' || monthStage === '绝') {
    score -= 1
    evidence.push(`月令十二长生为${monthStage}`)
  }

  const supportStems = Object.values(fourPillars).filter((pillar) => {
    const stem = readSubstantialChartString(pillar.stem)
    return Boolean(stem && getWuxing(stem) === dayElement)
  }).length
  if (supportStems >= 3) {
    score += 1
    evidence.push('天干同类生扶偏多')
  }

  let label: StrengthLabel = '趋于平衡'
  if (score >= 2) label = '偏强'
  if (score <= -2) label = '偏弱'

  return {
    label,
    score,
    method: 'heuristic-v1',
    evidence,
  }
}
