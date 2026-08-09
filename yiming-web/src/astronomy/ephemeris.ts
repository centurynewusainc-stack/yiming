import {
  Body, Equator, GeoVector, Observer, RotateVector, Rotation_EQJ_ECT,
  SiderealTime, SphereFromVector, SunPosition,
} from 'astronomy-engine'

export const EPHEMERIS_VERSION = 'astronomy-engine@2.1.19-v1'

export const EPHEMERIS_BODIES = [Body.Sun, Body.Moon, Body.Mercury, Body.Venus, Body.Mars, Body.Jupiter, Body.Saturn, Body.Uranus, Body.Neptune, Body.Pluto] as const
export type EphemerisBody = typeof EPHEMERIS_BODIES[number]

const LABELS: Record<EphemerisBody, string> = {
  [Body.Sun]: '太阳', [Body.Moon]: '月亮', [Body.Mercury]: '水星', [Body.Venus]: '金星', [Body.Mars]: '火星',
  [Body.Jupiter]: '木星', [Body.Saturn]: '土星', [Body.Uranus]: '天王星', [Body.Neptune]: '海王星', [Body.Pluto]: '冥王星',
}
const normalize = (value: number) => ((value % 360) + 360) % 360
const signed = (value: number) => ((value + 540) % 360) - 180
const round = (value: number, digits = 8) => Number(value.toFixed(digits))

export type EphemerisPosition = {
  body: EphemerisBody
  label: string
  longitude: number
  latitude: number
  rightAscensionHours: number
  declinationDegrees: number
  distanceAu: number
  speedDegreesPerDay: number
  retrograde: boolean
}

export type EphemerisSnapshot = {
  version: typeof EPHEMERIS_VERSION
  utc: string
  julianDayUtc: number
  observer: { latitude: number; longitude: number; altitudeMeters: number }
  greenwichSiderealDegrees: number
  localSiderealDegrees: number
  positions: EphemerisPosition[]
}

export type EphemerisTrajectoryPoint = { utc: string; julianDayUtc: number; positions: Array<{ body: EphemerisBody; longitude: number; latitude: number; retrograde: boolean }> }

export const julianDayUtcFromDate = (date: Date) => date.getTime() / 86400000 + 2440587.5
export const dateFromJulianDayUtc = (julianDayUtc: number) => new Date((julianDayUtc - 2440587.5) * 86400000)

/** Mean ascending lunar node, tropical longitude of date. Candidate use only. */
export const calculateMeanLunarNodeLongitude = (julianDayUtc: number): number => {
  const t = (julianDayUtc - 2451545) / 36525
  return round(normalize(125.04452 - 1934.136261 * t + 0.0020708 * t * t + (t * t * t) / 450000))
}

const eclipticAt = (body: EphemerisBody, date: Date) => {
  if (body === Body.Sun) {
    const sun = SunPosition(date)
    return { longitude: normalize(sun.elon), latitude: sun.elat, distanceAu: Math.hypot(sun.vec.x, sun.vec.y, sun.vec.z) }
  }
  const vector = GeoVector(body, date, true)
  const spherical = SphereFromVector(RotateVector(Rotation_EQJ_ECT(date), vector))
  return { longitude: normalize(spherical.lon), latitude: spherical.lat, distanceAu: spherical.dist }
}

export const calculateSolarLongitude = (dateOrJulianDay: Date | number) => eclipticAt(Body.Sun, typeof dateOrJulianDay === 'number' ? dateFromJulianDayUtc(dateOrJulianDay) : dateOrJulianDay).longitude

export const calculateEphemerisSnapshot = (input: { utc: string | Date; latitude: number; longitude: number; altitudeMeters?: number }): EphemerisSnapshot => {
  const date = input.utc instanceof Date ? new Date(input.utc) : new Date(input.utc)
  if (Number.isNaN(date.getTime())) throw new Error('UTC 时刻无效')
  if (!Number.isFinite(input.latitude) || input.latitude < -90 || input.latitude > 90) throw new Error('纬度必须位于 -90° 至 90°')
  if (!Number.isFinite(input.longitude) || input.longitude < -180 || input.longitude > 180) throw new Error('经度必须位于 -180° 至 180°')
  const altitudeMeters = input.altitudeMeters ?? 0
  if (!Number.isFinite(altitudeMeters) || altitudeMeters < -500 || altitudeMeters > 10000) throw new Error('海拔必须位于 -500 至 10000 米')
  const observer = new Observer(input.latitude, input.longitude, altitudeMeters)
  const positions = EPHEMERIS_BODIES.map((body): EphemerisPosition => {
    const current = eclipticAt(body, date)
    const before = eclipticAt(body, new Date(date.getTime() - 12 * 3600000))
    const after = eclipticAt(body, new Date(date.getTime() + 12 * 3600000))
    const equatorial = Equator(body, date, observer, true, true)
    const speed = signed(after.longitude - before.longitude)
    return { body, label: LABELS[body], longitude: round(current.longitude), latitude: round(current.latitude), rightAscensionHours: round(equatorial.ra), declinationDegrees: round(equatorial.dec), distanceAu: round(current.distanceAu), speedDegreesPerDay: round(speed), retrograde: speed < 0 }
  })
  const greenwichSiderealDegrees = normalize(SiderealTime(date) * 15)
  return {
    version: EPHEMERIS_VERSION, utc: date.toISOString(), julianDayUtc: round(julianDayUtcFromDate(date)),
    observer: { latitude: input.latitude, longitude: input.longitude, altitudeMeters },
    greenwichSiderealDegrees: round(greenwichSiderealDegrees), localSiderealDegrees: round(normalize(greenwichSiderealDegrees + input.longitude)), positions,
  }
}

export const calculateEphemerisTrajectory = (input: { centerUtc: string | Date; latitude: number; longitude: number; altitudeMeters?: number; daysBefore?: number; daysAfter?: number; stepHours?: number; bodies?: EphemerisBody[] }) => {
  const center = input.centerUtc instanceof Date ? input.centerUtc : new Date(input.centerUtc); if (Number.isNaN(center.getTime())) throw new Error('轨迹中心时刻无效')
  const daysBefore = Math.min(365, Math.max(0, input.daysBefore ?? 15)); const daysAfter = Math.min(365, Math.max(0, input.daysAfter ?? 15)); const stepHours = Math.min(168, Math.max(1, input.stepHours ?? 24)); const bodies = input.bodies || [...EPHEMERIS_BODIES]
  const points: EphemerisTrajectoryPoint[]=[]; for(let offset=-daysBefore*24;offset<=daysAfter*24;offset+=stepHours){const date=new Date(center.getTime()+offset*3600000);const snapshot=calculateEphemerisSnapshot({utc:date,latitude:input.latitude,longitude:input.longitude,altitudeMeters:input.altitudeMeters});points.push({utc:date.toISOString(),julianDayUtc:snapshot.julianDayUtc,positions:snapshot.positions.filter((item)=>bodies.includes(item.body)).map(({body,longitude,latitude,retrograde})=>({body,longitude,latitude,retrograde}))})}
  return { version: EPHEMERIS_VERSION, centerUtc: center.toISOString(), stepHours, points }
}
