import { Body } from 'astronomy-engine'
import { calculateEphemerisSnapshot, calculateSolarLongitude, julianDayUtcFromDate } from '../../astronomy/ephemeris'
import { resolvePreciseBirthMoment } from '../../time/preciseBirthMoment'
import type { AstrologyAngle, AstrologyAspect, AstrologyCoreChart, AstrologyInput } from './types'

const SIGNS = ['白羊','金牛','双子','巨蟹','狮子','处女','天秤','天蝎','射手','摩羯','水瓶','双鱼'] as const
const normalize = (value: number) => ((value % 360) + 360) % 360
const radians = (value: number) => value * Math.PI / 180
const degrees = (value: number) => value * 180 / Math.PI
const round = (value: number, digits = 6) => Number(value.toFixed(digits))
const angle = (longitude: number, label: string, precision: AstrologyAngle['precision']): AstrologyAngle => { const normalized = normalize(longitude); const signIndex = Math.floor(normalized/30); return { longitude: round(normalized), sign: SIGNS[signIndex], degreeInSign: round(normalized-signIndex*30, 3), label, precision } }
const ASPECTS: Array<{kind:AstrologyAspect['kind'];angle:number;orb:number}>=[{kind:'合相',angle:0,orb:8},{kind:'六合',angle:60,orb:4},{kind:'刑相',angle:90,orb:6},{kind:'拱相',angle:120,orb:6},{kind:'对冲',angle:180,orb:8}]
const calculateAspects=(positions:AstrologyCoreChart['planets']):AstrologyAspect[]=>positions.flatMap((left,leftIndex)=>positions.slice(leftIndex+1).flatMap((right)=>{const separation=Math.abs(((right.longitude-left.longitude+540)%360)-180);const aspect=ASPECTS.map((item)=>({...item,difference:Math.abs(separation-item.angle)})).filter((item)=>item.difference<=item.orb).sort((a,b)=>a.difference-b.difference)[0];return aspect?[{leftBody:left.body,leftLabel:left.label,rightBody:right.body,rightLabel:right.label,kind:aspect.kind,exactAngle:aspect.angle,separation:round(separation,4),orb:round(aspect.difference,4),status:'candidate-closed' as const}]:[]}))

export { calculateSolarLongitude }
export const calculateJulianDayUtc = (input: { year: number; month: number; day: number; hour: number; minute: number; timezone?: string }) => {
  const moment = resolvePreciseBirthMoment({ localDate: `${input.year.toString().padStart(4,'0')}-${input.month.toString().padStart(2,'0')}-${input.day.toString().padStart(2,'0')}`, localTime: `${input.hour.toString().padStart(2,'0')}:${input.minute.toString().padStart(2,'0')}`, timezoneId: input.timezone || 'Asia/Shanghai', ambiguousTime: 'earlier' })
  return julianDayUtcFromDate(new Date(moment.resolvedUtc))
}

export const calculateAstrologyCoreChart = (input: AstrologyInput): AstrologyCoreChart => {
  const moment = input.resolvedUtcOverride
    ? (() => {
        const date = new Date(input.resolvedUtcOverride)
        if (Number.isNaN(date.getTime())) throw new Error('历史资料 UTC 时刻无效')
        if (!Number.isFinite(input.utcOffsetMinutesOverride)) throw new Error('历史资料必须同时提供 UTC 偏移分钟数')
        return { resolvedUtc: date.toISOString(), utcOffsetMinutes: input.utcOffsetMinutesOverride! }
      })()
    : resolvePreciseBirthMoment({ localDate: input.birthDate, localTime: input.birthTime, timezoneId: input.timezone, ambiguousTime: input.ambiguousTime || 'reject', location: { latitude: input.latitude, longitude: input.longitude, ...(input.altitudeMeters !== undefined ? { altitudeMeters: input.altitudeMeters } : {}), source: 'user', precision: 'city' } })
  const snapshot = calculateEphemerisSnapshot({ utc: moment.resolvedUtc, latitude: input.latitude, longitude: input.longitude, altitudeMeters: input.altitudeMeters })
  const date = new Date(moment.resolvedUtc); const t = (snapshot.julianDayUtc-2451545)/36525
  const epsilon = 23.439291-0.0130042*t; const theta = radians(snapshot.localSiderealDegrees); const eps = radians(epsilon); const lat = radians(input.latitude)
  const asc = normalize(degrees(Math.atan2(-Math.cos(theta), Math.sin(theta)*Math.cos(eps)+Math.tan(lat)*Math.sin(eps))))
  const mc = normalize(degrees(Math.atan2(Math.sin(theta), Math.cos(theta)*Math.cos(eps))))
  const ascSignStart = Math.floor(asc/30)*30; const houses = Array.from({ length: 12 }, (_, index) => ({ house: index+1, sign: SIGNS[(Math.floor(asc/30)+index)%12], startLongitude: normalize(ascSignStart+index*30) }))
  const sunPosition = snapshot.positions.find((item) => item.body === Body.Sun)!; const moonPosition = snapshot.positions.find((item) => item.body === Body.Moon)!
  return { id: `astrology_${input.birthDate.replaceAll('-','')}_${input.birthTime.replace(':','')}_${round(input.latitude,3)}_${round(input.longitude,3)}`, method: 'astrology', policy: { version: 'astrology-core-v2', zodiac: 'tropical', coordinates: 'wgs84-user-input', timezone: input.timezone, houseSystem: 'whole-sign', ephemeris: snapshot.version, planetMatrixStatus: 'candidate-closed' }, input, resolvedUtc: date.toISOString(), utcOffsetMinutes: moment.utcOffsetMinutes, julianDayUtc: snapshot.julianDayUtc, localSiderealDegrees: snapshot.localSiderealDegrees, sun: angle(sunPosition.longitude,'太阳','published'), moon: angle(moonPosition.longitude,'月亮','candidate'), planets: snapshot.positions, aspects:calculateAspects(snapshot.positions), ascendant: angle(asc,'上升','candidate'), midheaven: angle(mc,'天顶','candidate'), houses, boundaries: ['日月与行星矩阵已迁移到版本化本地天文历书；月亮、行星、相位与逆行在外部黄金用例核验前保持候选。','ASC/MC 与整宫制在人工交叉核对前为候选。','出生民用时间、IANA 时区与坐标均写入计算轨迹；不根据地点名称猜测经纬度。'] }
}
