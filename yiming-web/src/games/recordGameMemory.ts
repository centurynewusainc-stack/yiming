import {
  getConsultationPreferences,
  saveConsultationPreferences,
} from '../core/consultationPreferences'
import { appendMemoryEvent } from '../core/memoryTimeline'
import { hasValidConsultationChartSignal } from '../consultation/chartSignalGate'
import { resolveMemoryProgramHint } from '../consultation/programSignals'
import { buildFallbackReport } from '../consultation/reportTemplate'
import type { ConsultationCategory, ConsultationIntake, ConsultationMethod } from '../consultation/types'
import { readSubstantialChartString } from './shared/chartString'

/** 游戏记忆 programHint：与咨询 create/switch/follow-up 同源走 resolveMemoryProgramHint */
export const buildGameMemoryProgramHint = (
  category: ConsultationCategory,
  method: ConsultationMethod,
  divinationData: unknown,
  question = '',
): string | undefined => {
  // 空壳盘不写程序线索，避免方法标签冒充已读盘面
  if (!hasValidConsultationChartSignal(method, divinationData)) {
    return undefined
  }
  const intake: ConsultationIntake = {
    category,
    question: readSubstantialChartString(question) || '游戏解盘',
    background: '',
    focusAreas: [],
    urgency: 'medium',
    preferredStyle: 'professional',
  }
  const fallback = buildFallbackReport(intake, method, divinationData)
  return resolveMemoryProgramHint(fallback.divinationBasis.coreSignals)
}

/** 游戏解盘：写记忆时间线，并回写本机习惯议题/方法（与咨询主路径同源） */
export const recordGameMemory = (input: {
  threadId: string
  category: ConsultationCategory
  method: ConsultationMethod
  title: string
  createdAt: number
  programHint?: string
  /** 传入时优先从盘面信号 resolveMemoryProgramHint，避免手写空壳线索 */
  divinationData?: unknown
  question?: string
}): void => {
  const programHint =
    input.divinationData != null
      ? buildGameMemoryProgramHint(input.category, input.method, input.divinationData, input.question)
      : input.programHint

  appendMemoryEvent({
    threadId: input.threadId,
    category: input.category,
    method: input.method,
    title: input.title,
    createdAt: input.createdAt,
    ...(programHint ? { programHint } : {}),
  })
  try {
    const prefs = getConsultationPreferences()
    saveConsultationPreferences({
      ...prefs,
      lastCategory: input.category,
      lastMethod: input.method,
    })
  } catch (error) {
    console.warn('Failed to save consultation preferences from game memory', error)
  }
}
