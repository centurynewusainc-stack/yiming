import type { ConsultationMethod } from '../consultation/types'

export const METHOD_QUALITY_METRICS_KEY = 'yiming-method-quality-metrics-v1'
export type MethodQualityCounters = { total: number; fallback: number; deterministic: number; blankRejected: number }
export type MethodQualityMetrics = Partial<Record<ConsultationMethod, MethodQualityCounters>>

const empty = (): MethodQualityCounters => ({ total: 0, fallback: 0, deterministic: 0, blankRejected: 0 })
export const readMethodQualityMetrics = (): MethodQualityMetrics => {
  if (typeof localStorage === 'undefined') return {}
  try { return JSON.parse(localStorage.getItem(METHOD_QUALITY_METRICS_KEY) || '{}') as MethodQualityMetrics } catch { return {} }
}
export const recordMethodQualityOutcome = (method: ConsultationMethod, outcome: { fallback: boolean; deterministic: boolean; blankRejected: boolean }): void => {
  if (typeof localStorage === 'undefined') return
  try {
    const metrics = readMethodQualityMetrics(); const current = metrics[method] ?? empty()
    metrics[method] = { total: current.total + 1, fallback: current.fallback + Number(outcome.fallback), deterministic: current.deterministic + Number(outcome.deterministic), blankRejected: current.blankRejected + Number(outcome.blankRejected) }
    localStorage.setItem(METHOD_QUALITY_METRICS_KEY, JSON.stringify(metrics))
  } catch {
    // 质量遥测不得影响咨询主链路。
  }
}
