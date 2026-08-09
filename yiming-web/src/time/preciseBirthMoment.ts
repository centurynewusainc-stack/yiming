export type BirthTimePrecision = 'exact' | 'approximate' | 'range' | 'unknown'
export type BirthClockPolicy = 'civil' | 'mean-solar' | 'apparent-solar'

export type BirthLocation = {
  name?: string
  latitude: number
  longitude: number
  altitudeMeters?: number
  source: 'user' | 'geocoder' | 'imported'
  precision: 'exact' | 'city' | 'region'
}

export type PreciseBirthMoment = {
  localDate: string
  localTime: string
  timePrecision: BirthTimePrecision
  uncertaintyMinutes?: number
  location?: BirthLocation
  timezoneId: string
  resolvedUtc: string
  utcOffsetMinutes: number
  clockPolicy: BirthClockPolicy
  tzdbVersion: string
  conversionTrace: string[]
}

export type ResolveBirthMomentInput = {
  localDate: string
  localTime: string
  timezoneId: string
  timePrecision?: BirthTimePrecision
  uncertaintyMinutes?: number
  location?: BirthLocation
  clockPolicy?: BirthClockPolicy
  tzdbVersion?: string
  ambiguousTime?: 'earlier' | 'later' | 'reject'
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const TIME_PATTERN = /^\d{2}:\d{2}$/

const partsAt = (instant: number, timezoneId: string) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezoneId,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(instant))
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return {
    year: Number(values.year), month: Number(values.month), day: Number(values.day),
    hour: Number(values.hour), minute: Number(values.minute), second: Number(values.second),
  }
}

export const isValidTimezoneId = (timezoneId: string) => {
  try { new Intl.DateTimeFormat('en', { timeZone: timezoneId }).format(0); return true } catch { return false }
}

export const validateBirthLocation = (location: BirthLocation) => {
  if (!Number.isFinite(location.latitude) || location.latitude < -90 || location.latitude > 90) throw new Error('纬度必须位于 -90° 至 90°')
  if (!Number.isFinite(location.longitude) || location.longitude < -180 || location.longitude > 180) throw new Error('经度必须位于 -180° 至 180°，东经为正')
  if (location.altitudeMeters !== undefined && (!Number.isFinite(location.altitudeMeters) || location.altitudeMeters < -500 || location.altitudeMeters > 10000)) throw new Error('海拔必须位于 -500 至 10000 米')
}

const parseCivil = (localDate: string, localTime: string) => {
  if (!DATE_PATTERN.test(localDate) || !TIME_PATTERN.test(localTime)) throw new Error('出生日期或时间格式不正确')
  const [year, month, day] = localDate.split('-').map(Number)
  const [hour, minute] = localTime.split(':').map(Number)
  const check = new Date(Date.UTC(year, month - 1, day))
  if (year < 1600 || year > 2400 || check.getUTCFullYear() !== year || check.getUTCMonth() + 1 !== month || check.getUTCDate() !== day || hour < 0 || hour > 23 || minute < 0 || minute > 59) throw new Error('出生日期或时间不存在')
  return { year, month, day, hour, minute }
}

const offsetMinutesAt = (instant: number, timezoneId: string) => {
  const parts = partsAt(instant, timezoneId)
  return Math.round((Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - Math.floor(instant / 1000) * 1000) / 60000)
}

const sameCivil = (instant: number, timezoneId: string, civil: ReturnType<typeof parseCivil>) => {
  const actual = partsAt(instant, timezoneId)
  return actual.year === civil.year && actual.month === civil.month && actual.day === civil.day && actual.hour === civil.hour && actual.minute === civil.minute
}

export const resolveCivilInstant = (localDate: string, localTime: string, timezoneId: string) => {
  const civil = parseCivil(localDate, localTime)
  if (!isValidTimezoneId(timezoneId)) throw new Error('IANA 时区标识无效')
  const wallAsUtc = Date.UTC(civil.year, civil.month - 1, civil.day, civil.hour, civil.minute)
  const offsets = new Set<number>()
  for (let hours = -48; hours <= 48; hours += 6) offsets.add(offsetMinutesAt(wallAsUtc + hours * 3600000, timezoneId))
  const candidates = [...offsets]
    .map((offset) => ({ instant: wallAsUtc - offset * 60000, offset }))
    .filter((candidate) => sameCivil(candidate.instant, timezoneId, civil))
    .sort((left, right) => left.instant - right.instant)
  if (!candidates.length) throw new Error('该民用时间在所选时区不存在，可能位于夏令时跳变区间')
  return { civil, candidates }
}

export const resolvePreciseBirthMoment = (input: ResolveBirthMomentInput): PreciseBirthMoment => {
  const timezoneId = input.timezoneId.trim()
  const { candidates } = resolveCivilInstant(input.localDate, input.localTime, timezoneId)
  if (candidates.length > 1 && (!input.ambiguousTime || input.ambiguousTime === 'reject')) throw new Error('该民用时间在夏令时回拨时出现两次，请选择较早或较晚时刻')
  const selected = input.ambiguousTime === 'later' ? candidates.at(-1)! : candidates[0]
  const timePrecision = input.timePrecision ?? 'exact'
  const uncertaintyMinutes = input.uncertaintyMinutes
  if (uncertaintyMinutes !== undefined && (!Number.isInteger(uncertaintyMinutes) || uncertaintyMinutes < 0 || uncertaintyMinutes > 1440)) throw new Error('时间误差范围必须是 0 至 1440 分钟的整数')
  if (input.location) validateBirthLocation(input.location)
  const clockPolicy = input.clockPolicy ?? 'civil'
  if (clockPolicy !== 'civil') throw new Error('平太阳时与真太阳时必须由 F3 政策比较器换算，不能在档案保存时静默替换民用时间')
  return {
    localDate: input.localDate,
    localTime: input.localTime,
    timePrecision,
    ...(uncertaintyMinutes !== undefined ? { uncertaintyMinutes } : {}),
    ...(input.location ? { location: input.location } : {}),
    timezoneId,
    resolvedUtc: new Date(selected.instant).toISOString(),
    utcOffsetMinutes: selected.offset,
    clockPolicy,
    tzdbVersion: input.tzdbVersion || 'runtime-icu',
    conversionTrace: [
      `保留民用时间 ${input.localDate} ${input.localTime}`,
      `使用 IANA 时区 ${timezoneId}`,
      `解析 UTC 偏移 ${selected.offset >= 0 ? '+' : ''}${selected.offset} 分钟`,
      ...(candidates.length > 1 ? [`DST 重叠时间选择 ${input.ambiguousTime === 'later' ? '较晚' : '较早'}时刻`] : []),
      `得到 UTC ${new Date(selected.instant).toISOString()}`,
    ],
  }
}

