import { describe, expect, it } from 'vitest'
import { resolveCivilInstant, resolvePreciseBirthMoment, validateBirthLocation } from './preciseBirthMoment'

describe('precise birth moment', () => {
  it('resolves Shanghai civil time without hard-coded offset logic', () => {
    const result = resolvePreciseBirthMoment({ localDate: '2000-01-01', localTime: '12:00', timezoneId: 'Asia/Shanghai' })
    expect(result.resolvedUtc).toBe('2000-01-01T04:00:00.000Z')
    expect(result.utcOffsetMinutes).toBe(480)
  })

  it('resolves a non-China IANA timezone', () => {
    const result = resolvePreciseBirthMoment({ localDate: '2000-01-01', localTime: '12:00', timezoneId: 'America/New_York' })
    expect(result.resolvedUtc).toBe('2000-01-01T17:00:00.000Z')
    expect(result.utcOffsetMinutes).toBe(-300)
  })

  it('rejects DST gaps and requires a choice for overlaps', () => {
    expect(() => resolveCivilInstant('2024-03-10', '02:30', 'America/New_York')).toThrow(/不存在/)
    expect(() => resolvePreciseBirthMoment({ localDate: '2024-11-03', localTime: '01:30', timezoneId: 'America/New_York' })).toThrow(/出现两次/)
    const earlier = resolvePreciseBirthMoment({ localDate: '2024-11-03', localTime: '01:30', timezoneId: 'America/New_York', ambiguousTime: 'earlier' })
    const later = resolvePreciseBirthMoment({ localDate: '2024-11-03', localTime: '01:30', timezoneId: 'America/New_York', ambiguousTime: 'later' })
    expect(Date.parse(later.resolvedUtc) - Date.parse(earlier.resolvedUtc)).toBe(3600000)
  })

  it('validates coordinates and forbids silent solar-time conversion', () => {
    expect(() => validateBirthLocation({ latitude: 91, longitude: 0, source: 'user', precision: 'city' })).toThrow(/纬度/)
    expect(() => resolvePreciseBirthMoment({ localDate: '2000-01-01', localTime: '12:00', timezoneId: 'Asia/Shanghai', clockPolicy: 'apparent-solar' })).toThrow(/F3/)
  })
})
