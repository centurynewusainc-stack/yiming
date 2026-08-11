import { describe, expect, it } from 'vitest'
import { generateQiMenChart } from './logic'
import { buildQimenAnalysisPayload, formatDateTimeInput } from './qimenPageModel'

describe('qimen page model', () => {
  it('formats local wall-clock values for datetime-local', () => {
    expect(formatDateTimeInput(new Date(2026, 7, 11, 9, 5))).toBe('2026-08-11T09:05')
  })

  it('builds the stable AI payload from deterministic chart data', () => {
    const chart = generateQiMenChart(new Date(2026, 7, 11, 9, 5))
    expect(buildQimenAnalysisPayload(chart, '今年事业如何')).toMatchObject({
      type: 'qimen', question: '今年事业如何', chart,
      escapeType: chart.escapeType, bureauNumber: chart.bureauNumber,
      dutyChief: chart.dutyChief, dutyDoor: chart.dutyDoor,
    })
  })
})
