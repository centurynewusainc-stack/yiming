import type { ConsultationDetailRecord } from '../records/recordApi'
import { publicPreview } from './publicPreview'
import { getPublicPreviewInsight, type PublicPreviewInsightTopic } from './publicPreviewInsights'
import type { PublicSourceRef } from './publicPreviewCase'

export const EINSTEIN_CASE_ID = 'historical-albert-einstein'
export const EINSTEIN_PUBLIC_OWNER_ID = 'historical_case_albert_einstein_v1'

export const EINSTEIN_CASE_THREAD_IDS = {
  natal: `${EINSTEIN_CASE_ID}-natal-v1`,
  career: `${EINSTEIN_CASE_ID}-career-v1`,
  wealth: `${EINSTEIN_CASE_ID}-wealth-v1`,
  relationship: `${EINSTEIN_CASE_ID}-relationship-v1`,
  family: `${EINSTEIN_CASE_ID}-family-v1`,
  fortune: `${EINSTEIN_CASE_ID}-fortune-v1`,
  lifekline: `${EINSTEIN_CASE_ID}-lifekline-v1`,
} as const

export type EinsteinCaseTopic = keyof typeof EINSTEIN_CASE_THREAD_IDS

export const EINSTEIN_CASE_SUBJECT = {
  name: '阿尔伯特·爱因斯坦',
  birthDate: '1879-03-14',
  birthTime: '11:30 LMT',
  birthPlace: '乌尔姆，德国',
  fourPillars: ['己卯', '丁卯', '丙申', '甲午'],
  dayMaster: '丙火',
} as const

const readText = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined

const readStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.flatMap((item) => readText(item) ? [readText(item)!] : []) : []

export type HistoricalCaseInsight = {
  topic: EinsteinCaseTopic
  threadId: string
  title: string
  conclusion: string
  summary: string
  basisSignals: string[]
  explanation?: string
  timing?: string
  warnings: string[]
  method: string
  updatedAt: number
  calculationVersion?: string
  promptVersion?: string
  modelId?: string
  sourceRefs?: readonly PublicSourceRef[]
}

export const toHistoricalCaseInsight = (
  topic: EinsteinCaseTopic,
  record: ConsultationDetailRecord,
): HistoricalCaseInsight => {
  const verdict = record.detail.verdict as Record<string, unknown>
  const evidence = record.detail.evidence as Record<string, unknown>
  const timing = record.detail.timing as Record<string, unknown>

  return {
    topic,
    threadId: record.threadId,
    title: readText(verdict.title) || record.title,
    conclusion: readText(verdict.conclusion) || record.summary,
    summary: record.summary,
    basisSignals: readStringArray(evidence.items).length
      ? readStringArray(evidence.items)
      : record.basisSignals || [],
    explanation: readText(evidence.explanation),
    timing: readText(timing.summary),
    warnings: readStringArray(record.detail.warnings),
    method: record.method,
    updatedAt: record.updatedAt,
  }
}

type HistoricalCaseLoader = (
  ownerId: string,
  threadId: string,
) => Promise<ConsultationDetailRecord>

const loadStoredEinsteinCase: HistoricalCaseLoader = async (ownerId, threadId) => {
  const { getConsultationRecordDetail } = await import('../records/recordApi')
  return getConsultationRecordDetail(ownerId, threadId)
}

const isPublicPreviewTopic = (
  topic: EinsteinCaseTopic,
): topic is PublicPreviewInsightTopic => topic !== 'lifekline'

export const resolveEinsteinCaseInsight = async (
  previewEnabled: boolean,
  topic: EinsteinCaseTopic,
  loadBackend: HistoricalCaseLoader = loadStoredEinsteinCase,
): Promise<HistoricalCaseInsight> => {
  if (previewEnabled) {
    if (!isPublicPreviewTopic(topic)) throw new Error('公开预览不提供人生年谱接口')
    const snapshot = getPublicPreviewInsight(topic)
    return {
      topic,
      threadId: EINSTEIN_CASE_THREAD_IDS[topic],
      title: snapshot.title,
      conclusion: snapshot.conclusion,
      summary: snapshot.conclusion,
      basisSignals: [...snapshot.basisSignals],
      explanation: snapshot.explanation,
      timing: snapshot.timing,
      warnings: [...snapshot.warnings],
      method: 'reviewed-deepseek-snapshot',
      updatedAt: Date.parse(snapshot.reviewedAt),
      calculationVersion: snapshot.calculationVersion,
      promptVersion: snapshot.promptVersion,
      modelId: snapshot.modelId,
      sourceRefs: snapshot.sourceRefs,
    }
  }

  const threadId = EINSTEIN_CASE_THREAD_IDS[topic]
  const record = await loadBackend(EINSTEIN_PUBLIC_OWNER_ID, threadId)
  return toHistoricalCaseInsight(topic, record)
}

export const fetchEinsteinCaseInsight = async (
  topic: EinsteinCaseTopic,
): Promise<HistoricalCaseInsight> => resolveEinsteinCaseInsight(publicPreview.enabled, topic)

export const fetchEinsteinCaseInsights = async (
  topics: EinsteinCaseTopic[] = ['natal', 'career', 'wealth', 'relationship', 'family', 'fortune'],
): Promise<HistoricalCaseInsight[]> =>
  Promise.all(topics.map(fetchEinsteinCaseInsight))

export type HistoricalLifeKlineCase = {
  insight: HistoricalCaseInsight
  kline: Array<{
    age: number
    year: number
    yearGanZhi: string
    daYun: string
    open: number
    close: number
    high: number
    low: number
    score: number
    summary: string
    wuxingAnalysis: string
  }>
  analysis: string
}

const isKlinePoint = (value: unknown): value is HistoricalLifeKlineCase['kline'][number] => {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return ['age', 'year', 'open', 'close', 'high', 'low', 'score'].every(
    (key) => typeof item[key] === 'number' && Number.isFinite(item[key]),
  ) && ['yearGanZhi', 'daYun', 'summary', 'wuxingAnalysis'].every(
    (key) => typeof item[key] === 'string',
  )
}

export const fetchEinsteinLifeKlineCase = async (): Promise<HistoricalLifeKlineCase> => {
  const record = await loadStoredEinsteinCase(
    EINSTEIN_PUBLIC_OWNER_ID,
    EINSTEIN_CASE_THREAD_IDS.lifekline,
  )
  const historicalCase = record.detail.historicalCase || {}
  const kline = Array.isArray(historicalCase.kline)
    ? historicalCase.kline.filter(isKlinePoint)
    : []
  if (!kline.length) throw new Error('历史案例年谱尚未同步')
  return {
    insight: toHistoricalCaseInsight('lifekline', record),
    kline,
    analysis: readText(historicalCase.analysis) || record.summary,
  }
}
