import { ensureAnonymousUserId } from './anonymousUser'
import { readSubstantialChartString } from '../games/shared/chartString'
import type { ConsultationBirthInfo } from '../consultation/types'
import { isValidTimezoneId, validateBirthLocation } from '../time/preciseBirthMoment'

export const ANON_PROFILE_STORAGE_KEY = 'yiming-anon-birth-profile'

const BIRTH_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const BIRTH_TIME_PATTERN = /^\d{2}:\d{2}$/

const isGender = (value: unknown): value is NonNullable<ConsultationBirthInfo['gender']> =>
  value === 'male' || value === 'female' || value === 'other'

const sanitizeBirthProfile = (profile: ConsultationBirthInfo): ConsultationBirthInfo => {
  const place = readSubstantialChartString(profile.birthPlace)
  const next: ConsultationBirthInfo = { ...profile }
  if (place) {
    next.birthPlace = place
  } else {
    delete next.birthPlace
  }
  if (next.preciseBirth) {
    const precise = next.preciseBirth
    if (!BIRTH_DATE_PATTERN.test(precise.localDate) || !BIRTH_TIME_PATTERN.test(precise.localTime) || !isValidTimezoneId(precise.timezoneId) || !Number.isFinite(precise.utcOffsetMinutes) || Number.isNaN(Date.parse(precise.resolvedUtc)) || !Array.isArray(precise.conversionTrace)) throw new Error('Invalid preciseBirth')
    if (precise.location) validateBirthLocation(precise.location)
    next.preciseBirth = { ...precise, conversionTrace: precise.conversionTrace.slice(0, 12), ...(precise.location ? { location: { ...precise.location } } : {}) }
  }
  return next
}

export const getAnonymousBirthProfile = (): ConsultationBirthInfo | null => {
  const raw = localStorage.getItem(ANON_PROFILE_STORAGE_KEY)
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as ConsultationBirthInfo
    if (parsed.birthDate && !BIRTH_DATE_PATTERN.test(parsed.birthDate)) return null
    if (parsed.birthTime && !BIRTH_TIME_PATTERN.test(parsed.birthTime)) return null
    if (parsed.gender && !isGender(parsed.gender)) return null
    try { return sanitizeBirthProfile(parsed) } catch { return null }
  } catch {
    return null
  }
}

export const saveAnonymousBirthProfile = (profile: ConsultationBirthInfo): ConsultationBirthInfo => {
  if (profile.birthDate && !BIRTH_DATE_PATTERN.test(profile.birthDate)) {
    throw new Error('Invalid birthDate, expected YYYY-MM-DD')
  }

  if (profile.birthTime && !BIRTH_TIME_PATTERN.test(profile.birthTime)) {
    throw new Error('Invalid birthTime, expected HH:mm')
  }

  if (profile.gender && !isGender(profile.gender)) {
    throw new Error('Invalid gender')
  }

  ensureAnonymousUserId()
  const normalized = sanitizeBirthProfile(profile)
  localStorage.setItem(ANON_PROFILE_STORAGE_KEY, JSON.stringify(normalized))
  return normalized
}
