import type { ConsultationCategory, ConsultationMethod, ConsultationReport, ConsultationThread } from './types'
import { readSubstantialChartString } from '../games/shared/chartString'

export const CONSULTATION_THREADS_STORAGE_KEY = 'yiming-consultation-threads'
/** 兼容旧版本机 key，读取时迁移到 CONSULTATION_THREADS_STORAGE_KEY */
export const LEGACY_CONSULTATION_THREADS_STORAGE_KEY = 'zhouwenwang-consultation-threads'
const MAX_THREADS = 100

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string')

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const CONSULTATION_CATEGORIES = new Set<ConsultationCategory>(['relationship', 'career', 'wealth', 'family', 'fortune', 'dream'])
const CONSULTATION_METHODS = new Set<ConsultationMethod>(['liuyao', 'qimen', 'bazi', 'zhougong', 'palmistry'])

const isConsultationCategory = (value: unknown): value is ConsultationCategory =>
  typeof value === 'string' && CONSULTATION_CATEGORIES.has(value as ConsultationCategory)

const isConsultationMethod = (value: unknown): value is ConsultationMethod =>
  typeof value === 'string' && CONSULTATION_METHODS.has(value as ConsultationMethod)

/** 本机旧数据兼容：问题/背景/关注点拒仅标点壳 */
const sanitizeStoredIntake = (
  intake: ConsultationThread['intake'],
): ConsultationThread['intake'] => {
  const focusAreas = Array.isArray(intake.focusAreas)
    ? Array.from(
        new Set(
          intake.focusAreas
            .map((item) => readSubstantialChartString(item))
            .filter((item): item is string => Boolean(item)),
        ),
      )
    : []

  const birthInfo = intake.birthInfo
    ? (() => {
        const next = { ...intake.birthInfo }
        const place = readSubstantialChartString(next.birthPlace)
        if (place) {
          next.birthPlace = place
        } else {
          delete next.birthPlace
        }
        return next
      })()
    : undefined

  return {
    ...intake,
    question: readSubstantialChartString(intake.question) || '咨询问题',
    background: readSubstantialChartString(intake.background) ?? '',
    focusAreas,
    ...(birthInfo ? { birthInfo } : {}),
  }
}

const sanitizeStoredThread = (thread: ConsultationThread): ConsultationThread => ({
  ...thread,
  intake: sanitizeStoredIntake(thread.intake),
})

const hasStringFields = (value: Record<string, unknown>, fields: string[]): boolean =>
  fields.every((field) => typeof value[field] === 'string')

const isMethodRecommendation = (value: unknown): boolean => {
  if (!isRecord(value)) {
    return false
  }

  return (
    isConsultationMethod(value.method) &&
    typeof value.label === 'string' &&
    typeof value.reason === 'string' &&
    Array.isArray(value.alternatives) &&
    value.alternatives.every(
      (alternative) =>
        isRecord(alternative) &&
        isConsultationMethod(alternative.method) &&
        typeof alternative.label === 'string' &&
        typeof alternative.reason === 'string',
    )
  )
}

const isConsultationReport = (value: unknown): value is ConsultationReport => {
  if (!isRecord(value)) {
    return false
  }

  const { summary, divinationBasis, situation, riskWarnings, actionPlan, timeline, followUpSuggestions } = value

  return (
    isRecord(summary) &&
    hasStringFields(summary, ['title', 'conclusion', 'confidence']) &&
    isRecord(divinationBasis) &&
    isConsultationMethod(divinationBasis.method) &&
    hasStringFields(divinationBasis, ['methodLabel', 'explanation']) &&
    isStringArray(divinationBasis.coreSignals) &&
    isRecord(situation) &&
    hasStringFields(situation, ['currentState', 'opportunity', 'obstacle']) &&
    isStringArray(situation.hiddenFactors) &&
    isStringArray(riskWarnings) &&
    isRecord(actionPlan) &&
    isStringArray(actionPlan.immediate) &&
    isStringArray(actionPlan.shortTerm) &&
    isStringArray(actionPlan.avoid) &&
    isRecord(timeline) &&
    hasStringFields(timeline, ['sevenDays', 'thirtyDays', 'ninetyDays']) &&
    isStringArray(followUpSuggestions)
  )
}

const isConsultationThread = (value: unknown): value is ConsultationThread => {
  if (!isRecord(value)) {
    return false
  }

  const { id, intake, recommendation, freeReport, fullReport, isUnlocked, followUpsRemaining, messages, createdAt, updatedAt } = value

  return (
    typeof id === 'string' &&
    id.length > 0 &&
    isRecord(intake) &&
    isConsultationCategory(intake.category) &&
    typeof intake.question === 'string' &&
    typeof intake.background === 'string' &&
    isStringArray(intake.focusAreas) &&
    isMethodRecommendation(recommendation) &&
    isConsultationReport(freeReport) &&
    isConsultationReport(fullReport) &&
    typeof isUnlocked === 'boolean' &&
    typeof followUpsRemaining === 'number' &&
    Number.isFinite(followUpsRemaining) &&
    Array.isArray(messages) &&
    messages.every(
      (message) =>
        isRecord(message) &&
        typeof message.id === 'string' &&
        (message.role === 'user' || message.role === 'assistant') &&
        typeof message.content === 'string' &&
        typeof message.createdAt === 'number' &&
        Number.isFinite(message.createdAt),
    ) &&
    typeof createdAt === 'number' &&
    Number.isFinite(createdAt) &&
    typeof updatedAt === 'number' &&
    Number.isFinite(updatedAt)
  )
}

const readThreads = (): ConsultationThread[] => {
  let rawThreads: string | null

  try {
    rawThreads = localStorage.getItem(CONSULTATION_THREADS_STORAGE_KEY)
    if (!rawThreads) {
      const legacy = localStorage.getItem(LEGACY_CONSULTATION_THREADS_STORAGE_KEY)
      if (legacy) {
        localStorage.setItem(CONSULTATION_THREADS_STORAGE_KEY, legacy)
        localStorage.removeItem(LEGACY_CONSULTATION_THREADS_STORAGE_KEY)
        rawThreads = legacy
      }
    }
  } catch (error) {
    console.warn('Failed to read consultation threads from localStorage.', error)
    return []
  }

  if (!rawThreads) {
    return []
  }

  try {
    const parsedThreads = JSON.parse(rawThreads)
    return Array.isArray(parsedThreads)
      ? parsedThreads.filter(isConsultationThread).map(sanitizeStoredThread)
      : []
  } catch (error) {
    console.warn('Failed to parse consultation threads from localStorage.', error)
    return []
  }
}

const sortNewestFirst = (threads: ConsultationThread[]) =>
  [...threads].sort((left, right) => right.updatedAt - left.updatedAt)

const writeThreads = (threads: ConsultationThread[]): boolean => {
  try {
    localStorage.setItem(
      CONSULTATION_THREADS_STORAGE_KEY,
      JSON.stringify(sortNewestFirst(threads).slice(0, MAX_THREADS)),
    )
    localStorage.removeItem(LEGACY_CONSULTATION_THREADS_STORAGE_KEY)
    return true
  } catch (error) {
    console.warn('Failed to save consultation threads to localStorage.', error)
    return false
  }
}

export const getConsultationThreads = (): ConsultationThread[] => sortNewestFirst(readThreads())

export const getConsultationThread = (id: string): ConsultationThread | null =>
  getConsultationThreads().find((thread) => thread.id === id) ?? null

export const saveConsultationThread = (thread: ConsultationThread): boolean =>
  writeThreads([
    sanitizeStoredThread(thread),
    ...readThreads().filter((existingThread) => existingThread.id !== thread.id),
  ])

export const deleteConsultationThread = (id: string): void => {
  writeThreads(readThreads().filter((thread) => thread.id !== id))
}

export const clearConsultationThreads = (): void => {
  try {
    localStorage.removeItem(CONSULTATION_THREADS_STORAGE_KEY)
    localStorage.removeItem(LEGACY_CONSULTATION_THREADS_STORAGE_KEY)
  } catch (error) {
    console.warn('Failed to clear consultation threads from localStorage.', error)
  }
}
