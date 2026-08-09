/**
 * Legacy compatibility helper for older consumers.
 * ReportPage now treats specializedReport.ts as the primary report protocol.
 */
import { buildSpecializedReportModel } from './specializedReport'
import { readSubstantialChartString } from '../games/shared/chartString'
import type { ConsultationReport, ConsultationThread } from './types'

interface LiuYaoSource {
  originalHexagramName: string
  changedHexagramName?: string
  movingLines: number[]
  worldLine: number
  responseLine: number
}

interface BaziReadingSource {
  gender: '男' | '女'
  zodiacAnimal: string
  constellation: string
  fourPillars: {
    year: { stem: string; branch: string }
    month: { stem: string; branch: string }
    day: { stem: string; branch: string }
    hour: { stem: string; branch: string }
  }
  wuxingAnalysis: Record<string, number>
  keyPoints: string[]
}

interface QimenReadingSource {
  dutyChief: string
  dutyDoor: string
  palaces: Array<{
    position: number
    name: string
    direction: string
    earthStem: string
    heavenStem: string
    star: string
    door: string
    deity: string
    isCenter: boolean
  }>
  keyPoints: string[]
}

interface LiuYaoSpecialization {
  title: string
  originalHexagramName: string
  changedHexagramName?: string
  movingLines: string[]
  worldLine: string
  responseLine: string
  useGodSummary: string
  useGodReasoning: string[]
  timingHint: string
  timingReasoning: string[]
}

const lineLabels = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'] as const

const sentenceEndPattern = /[。！？]$/

const formatSentence = (text: string): string => {
  const normalized = readSubstantialChartString(text)

  if (!normalized) {
    return ''
  }

  return sentenceEndPattern.test(normalized) ? normalized : `${normalized}。`
}

const joinSentences = (parts: string[]): string =>
  parts
    .map(formatSentence)
    .filter(Boolean)
    .join(' ')

const getNeutralActionTranslation = (index: number): string => {
  const translations = [
    '说明当前阶段还需要先稳住核心节奏，再决定下一步如何推进。',
    '说明关键条件仍在调整，适合先看实际变化，再安排后续动作。',
    '说明更适合按阶段观察趋势，不宜过早下最终结论。',
  ] as const

  return translations[index] ?? '说明当前信号更适合先观察，再做下一步安排。'
}

const isValidLine = (line: number): boolean => Number.isInteger(line) && line >= 1 && line <= 6

export interface ReportReadingModel {
  verdict: {
    label: string
    text: string
    confidence: ConsultationReport['summary']['confidence']
  }
  evidence: {
    title: string
    items: string[]
    explanation: string
  }
  translation: {
    title: string
    text: string
  }
  actionChecklist: string[]
  actionLinks: Array<{
    evidence: string
    translation: string
    action: string
  }>
  timeline: Array<{
    label: string
    text: string
  }>
  misreadWarnings: string[]
  liuyaoSpecialization?: LiuYaoSpecialization
}

type ReportReadingThread = Pick<ConsultationThread, 'recommendation' | 'divinationData'>

const formatLine = (line: number): string => lineLabels[line - 1] ?? `${line}爻`

const buildUseGodReasoning = (source: LiuYaoSource): { summary: string; reasoning: string[] } => {
  const movingCount = source.movingLines.length

  return {
    summary: '本次重点先看世应位置、动爻变化与当前主导力量。',
    reasoning: [
      `世爻在${formatLine(source.worldLine)}，代表当前主动方或主观意志所在位置，需要先看这股力量是否稳定。`,
      `应爻在${formatLine(source.responseLine)}，代表外部回应或对位条件，世应之间的距离与状态决定了事情是否容易顺畅推进。`,
      movingCount > 0
        ? `本卦出现${movingCount}处动爻，说明局势并非静止，更适合观察变化过程而不是立刻下最终结论。`
        : '本卦没有动爻，说明当前趋势相对稳定，更需要关注既有格局而不是短期波动。',
    ],
  }
}

const buildTimingReasoning = (source: LiuYaoSource): { hint: string; reasoning: string[] } => {
  const movingCount = source.movingLines.length

  if (movingCount === 0) {
    return {
      hint: '先看 30 天内的稳定趋势，再决定是否调整长期期待。',
      reasoning: [
        '先看 30 天，是为了确认局势是否保持当前稳定状态。',
        '接着看 90 天，用来观察外部回应、节奏和资源条件是否逐步成形。',
        '如果 90 天内仍无明显变化，就要重新评估这件事是否值得继续投入。',
      ],
    }
  }

  return {
    hint: '先看 7 天与 30 天内的节奏变化，再决定是否继续推进。',
    reasoning: [
      '短期先看 7 天，是为了观察动爻引发的第一轮变化是否出现。',
      '30 天用于观察外部回应、节奏和资源条件是否开始成形。',
      '90 天是中期复盘节点，用来判断这件事是否值得继续投入或需要及时换路。',
    ],
  }
}

const buildLiuyaoSpecialization = (source: LiuYaoSource): LiuYaoSpecialization | undefined => {
  if (!source.movingLines.every(isValidLine) || !isValidLine(source.worldLine) || !isValidLine(source.responseLine)) {
    return undefined
  }

  const useGod = buildUseGodReasoning(source)
  const timing = buildTimingReasoning(source)

  return {
    title: '六爻卦象结果',
    originalHexagramName: source.originalHexagramName,
    changedHexagramName: source.changedHexagramName,
    movingLines: source.movingLines.map(formatLine),
    worldLine: `${formatLine(source.worldLine)}持世`,
    responseLine: `${formatLine(source.responseLine)}为应`,
    useGodSummary: useGod.summary,
    useGodReasoning: useGod.reasoning,
    timingHint: timing.hint,
    timingReasoning: timing.reasoning,
  }
}

export const buildReportReadingModel = (
  report: ConsultationReport,
  liuyaoSource?: LiuYaoSource,
  baziSource?: BaziReadingSource,
  qimenSource?: QimenReadingSource,
): ReportReadingModel => {
  const compatibilityThread: ReportReadingThread = {
    recommendation: {
      method: report.divinationBasis.method,
      label: report.divinationBasis.methodLabel,
      reason: 'legacy compatibility helper',
      alternatives: [],
    },
    divinationData:
      report.divinationBasis.method === 'liuyao' && liuyaoSource
        ? {
            originalHexagram: { name: liuyaoSource.originalHexagramName },
            changedHexagram: liuyaoSource.changedHexagramName
              ? { name: liuyaoSource.changedHexagramName }
              : undefined,
            movingLines: liuyaoSource.movingLines,
            worldYao: liuyaoSource.worldLine,
            responseYao: liuyaoSource.responseLine,
          }
        : report.divinationBasis.method === 'bazi' && baziSource
          ? baziSource
          : report.divinationBasis.method === 'qimen' && qimenSource
            ? qimenSource
            : undefined,
  }

  const specializedModel = buildSpecializedReportModel(compatibilityThread, report)
  const hasSpecializedActionLinks =
    ((report.divinationBasis.method === 'bazi' && Boolean(baziSource)) ||
      (report.divinationBasis.method === 'qimen' && Boolean(qimenSource))) &&
    specializedModel.actionLinks.length > 0
  const actionLinks = Array.from({ length: 3 }, (_, index) => ({
    evidence:
      (hasSpecializedActionLinks ? specializedModel.actionLinks[index]?.evidence : undefined) ??
      report.divinationBasis.coreSignals[index] ??
      `关键信号${index + 1}`,
    translation:
      (hasSpecializedActionLinks ? specializedModel.actionLinks[index]?.plainLanguage : undefined) ??
      getNeutralActionTranslation(index),
    action:
      (hasSpecializedActionLinks ? specializedModel.actionLinks[index]?.action : undefined) ??
      report.actionPlan.immediate[index] ??
      report.actionPlan.shortTerm[index] ??
      report.actionPlan.immediate[0] ??
      report.actionPlan.shortTerm[0] ??
      '先观察当前变化。',
  }))

  return {
    verdict: {
      label: specializedModel.verdict.title,
      text: specializedModel.verdict.conclusion,
      confidence: report.summary.confidence,
    },
    evidence: specializedModel.evidence,
    translation: specializedModel.translation.title === '白话解释'
      ? specializedModel.translation
      : {
          title: specializedModel.translation.title,
          text: joinSentences([
            report.situation.currentState,
            report.situation.opportunity,
            report.situation.obstacle ? `主要阻力是：${report.situation.obstacle}` : '',
          ]),
        },
    actionChecklist: [
      ...report.actionPlan.immediate,
      ...report.actionPlan.shortTerm,
    ].slice(0, 4),
    actionLinks,
    timeline: specializedModel.timing.windows.filter((window) => window.text),
    misreadWarnings: specializedModel.warnings,
    liuyaoSpecialization:
      report.divinationBasis.method === 'liuyao' && liuyaoSource
        ? buildLiuyaoSpecialization(liuyaoSource)
        : undefined,
  }
}
