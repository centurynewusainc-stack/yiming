import { describe, expect, it } from 'vitest'
import { buildFallbackReport } from '../consultation/reportTemplate'
import type { ConsultationIntake, ConsultationMethod } from '../consultation/types'
import { auditMethodReport } from './methodQuality'

const intake: ConsultationIntake = { question: '我现在应该怎么推进？', category: 'career', background: '正在评估下一步', focusAreas: ['节奏'], urgency: 'medium' }
const valid: Record<ConsultationMethod, unknown> = {
  bazi: { dayMaster: '甲', fourPillars: { day: { stem: '甲', branch: '子' } } },
  liuyao: { originalHexagram: { name: '乾为天' }, worldYao: 1, responseYao: 4, useGod: { relation: '官鬼', yaoPositions: [3] } },
  qimen: { escapeType: 'yang', bureauNumber: 3, day: '甲子' },
  zhougong: { keywords: ['考试'] },
  palmistry: { lineSummary: '三条主线清晰，承压尚稳' },
}

describe('P3 method quality metrics', () => {
  it.each(Object.entries(valid) as Array<[ConsultationMethod, unknown]>)('%s keeps deterministic traceability', (method, chart) => {
    const audit = auditMethodReport(method, chart, buildFallbackReport(intake, method, chart))
    expect(audit.chartSignalValid).toBe(true)
    expect(audit.deterministicCoverage).toBe(1)
    expect(audit.traceable).toBe(true)
  })

  it.each(['bazi', 'liuyao', 'qimen', 'zhougong', 'palmistry'] as ConsultationMethod[])('%s rejects blank shells', (method) => {
    const report = buildFallbackReport(intake, method, {})
    const audit = auditMethodReport(method, {}, report)
    expect(audit.chartSignalValid).toBe(false)
    expect(audit.deterministicSignalCount).toBe(0)
    expect(audit.traceable).toBe(true)
  })
})
