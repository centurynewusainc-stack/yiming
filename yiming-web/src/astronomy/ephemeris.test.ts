import { describe, expect, it } from 'vitest'
import { Body } from 'astronomy-engine'
import { calculateEphemerisSnapshot, calculateEphemerisTrajectory, calculateSolarLongitude, dateFromJulianDayUtc, julianDayUtcFromDate } from './ephemeris'

describe('versioned astronomy ephemeris', () => {
  it('keeps the J2000 UTC conversion stable', () => { const date = new Date('2000-01-01T12:00:00.000Z'); expect(julianDayUtcFromDate(date)).toBe(2451545); expect(dateFromJulianDayUtc(2451545).toISOString()).toBe(date.toISOString()) })
  it('calculates a complete deterministic planet snapshot', () => { const result = calculateEphemerisSnapshot({ utc: '2000-01-01T12:00:00.000Z', latitude: 39.9042, longitude: 116.4074 }); expect(result.positions).toHaveLength(10); expect(result.positions.map((item) => item.label)).toContain('月亮'); expect(result.localSiderealDegrees).toBeGreaterThanOrEqual(0); expect(result.localSiderealDegrees).toBeLessThan(360) })
  it('uses one solar longitude implementation for Date and Julian day', () => { const date = new Date('2024-03-20T03:06:00.000Z'); expect(calculateSolarLongitude(date)).toBeCloseTo(calculateSolarLongitude(julianDayUtcFromDate(date)), 6) })
  it('builds a bounded versioned trajectory',()=>{const result=calculateEphemerisTrajectory({centerUtc:'2024-01-01T00:00:00Z',latitude:0,longitude:0,daysBefore:1,daysAfter:1,stepHours:12,bodies:[Body.Sun,Body.Moon]});expect(result.points).toHaveLength(5);expect(result.points[0].positions).toHaveLength(2)})
})
