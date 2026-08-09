import { describe, expect, it } from 'vitest'
import { calculateHumanDesignCoreChart } from './engine'

describe('human design core v2', () => {
  it('builds 26 closed candidate activations and a deterministic BodyGraph candidate', () => {
    const chart = calculateHumanDesignCoreChart({ birthDate: '2000-01-01', birthTime: '12:00', timezone: 'Asia/Shanghai' })
    expect(chart.resolvedUtc).toBe('2000-01-01T04:00:00.000Z')
    expect(chart.activations).toHaveLength(26)
    expect(chart.activations.filter((item) => item.side === 'personality')).toHaveLength(13)
    expect(chart.activations.filter((item) => item.side === 'design')).toHaveLength(13)
    expect(chart.designDaysBeforeBirth).toBeGreaterThan(80)
    expect(chart.designDaysBeforeBirth).toBeLessThan(100)
    expect(chart.published.type).toBeNull()
    expect(chart.policy.bodygraphStatus).toBe('candidate-closed')
    expect(chart.bodygraph.status).toBe('candidate-closed')
    expect(chart.bodygraph.activeGates.length).toBeGreaterThan(0)
    expect(chart.bodygraph.profile).toMatch(/^[1-6]\/[1-6]$/)
  })
})
