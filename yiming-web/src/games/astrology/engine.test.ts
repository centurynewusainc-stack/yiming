import { describe, expect, it } from 'vitest'
import { calculateAstrologyCoreChart } from './engine'

describe('astrology core v2', () => {
  it('resolves an IANA birth time and publishes a traceable candidate planet matrix', () => {
    const chart = calculateAstrologyCoreChart({ birthDate: '2000-01-01', birthTime: '12:00', timezone: 'Asia/Shanghai', latitude: 31.2304, longitude: 121.4737 })
    expect(chart.resolvedUtc).toBe('2000-01-01T04:00:00.000Z')
    expect(chart.utcOffsetMinutes).toBe(480)
    expect(chart.planets).toHaveLength(10)
    expect(chart.houses).toHaveLength(12)
    expect(chart.policy.ephemeris).toContain('astronomy-engine@2.1.19')
    expect(chart.aspects.every((item) => item.status === 'candidate-closed')).toBe(true)
  })

  it('uses location for sidereal angles without changing the UTC instant', () => {
    const shanghai = calculateAstrologyCoreChart({ birthDate: '2000-01-01', birthTime: '12:00', timezone: 'Asia/Shanghai', latitude: 31.2304, longitude: 121.4737 })
    const westernChina = calculateAstrologyCoreChart({ birthDate: '2000-01-01', birthTime: '12:00', timezone: 'Asia/Shanghai', latitude: 43.8256, longitude: 87.6168 })
    expect(westernChina.resolvedUtc).toBe(shanghai.resolvedUtc)
    expect(westernChina.localSiderealDegrees).not.toBe(shanghai.localSiderealDegrees)
    expect(westernChina.ascendant.longitude).not.toBe(shanghai.ascendant.longitude)
  })

  it('accepts a sourced LMT conversion without silently applying a modern timezone', () => {
    const chart = calculateAstrologyCoreChart({
      birthDate: '1879-03-14', birthTime: '11:30', timezone: 'LMT +00:40',
      latitude: 48.4, longitude: 10, resolvedUtcOverride: '1879-03-14T10:50:00.000Z',
      utcOffsetMinutesOverride: 40,
    })
    expect(chart.resolvedUtc).toBe('1879-03-14T10:50:00.000Z')
    expect(chart.utcOffsetMinutes).toBe(40)
    expect(chart.sun.sign).toBe('双鱼')
  })
})
