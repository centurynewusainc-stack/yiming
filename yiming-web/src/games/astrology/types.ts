import type { EphemerisPosition } from '../../astronomy/ephemeris'
export interface AstrologyInput {
  birthDate: string
  birthTime: string
  latitude: number
  longitude: number
  altitudeMeters?: number
  timezone: string
  ambiguousTime?: 'earlier' | 'later' | 'reject'
  /**
   * 已由可追溯历史资料确认的 UTC 时刻。用于 LMT 等不能由现代 IANA
   * 民用时区准确还原的历史出生记录；普通用户输入不得填写此字段。
   */
  resolvedUtcOverride?: string
  utcOffsetMinutesOverride?: number
}
export interface AstrologyAngle { longitude: number; sign: string; degreeInSign: number; label: string; precision: 'candidate' | 'published' }
export interface AstrologyHouse { house: number; sign: string; startLongitude: number }
export interface AstrologyAspect { leftBody: string; leftLabel: string; rightBody: string; rightLabel: string; kind: '合相'|'六合'|'刑相'|'拱相'|'对冲'; exactAngle: number; separation: number; orb: number; status: 'candidate-closed' }
export interface AstrologyCoreChart { id: string; method: 'astrology'; policy: { version: 'astrology-core-v2'; zodiac: 'tropical'; coordinates: 'wgs84-user-input'; timezone: string; houseSystem: 'whole-sign'; ephemeris: string; planetMatrixStatus: 'candidate-closed' }; input: AstrologyInput; resolvedUtc: string; utcOffsetMinutes: number; julianDayUtc: number; localSiderealDegrees: number; sun: AstrologyAngle; moon: AstrologyAngle; planets: EphemerisPosition[]; aspects: AstrologyAspect[]; ascendant: AstrologyAngle; midheaven: AstrologyAngle; houses: AstrologyHouse[]; boundaries: string[] }
