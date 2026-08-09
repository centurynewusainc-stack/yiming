import { ensureAnonymousUserId } from './anonymousUser'
import { asConsultationCategory, asConsultationMethod } from '../consultation/reportTemplate'
import { readSubstantialChartString } from '../games/shared/chartString'
import type { ConsultationCategory, ConsultationMethod, PreferredStyle } from '../consultation/types'

export const CONSULTATION_PREFS_STORAGE_KEY = 'yiming-consultation-preferences'

export type ConsultationPreferences = {
  preferredStyle: PreferredStyle
  focusAreas: string[]
  lastCategory: ConsultationCategory | null
  lastMethod: ConsultationMethod | null
}

const DEFAULT_PREFS: ConsultationPreferences = {
  preferredStyle: 'professional',
  focusAreas: [],
  lastCategory: null,
  lastMethod: null,
}

const isPreferredStyle = (value: unknown): value is PreferredStyle =>
  value === 'professional' || value === 'gentle' || value === 'deep'

const sanitizeFocusAreas = (items: unknown): string[] => {
  if (!Array.isArray(items)) return []
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of items) {
    const text = readSubstantialChartString(item)
    if (!text || seen.has(text)) continue
    seen.add(text)
    result.push(text)
  }
  return result
}

export const getConsultationPreferences = (): ConsultationPreferences => {
  const raw = localStorage.getItem(CONSULTATION_PREFS_STORAGE_KEY)
  if (!raw) return { ...DEFAULT_PREFS }

  try {
    const parsed = JSON.parse(raw) as Partial<ConsultationPreferences>
    return {
      preferredStyle: isPreferredStyle(parsed.preferredStyle) ? parsed.preferredStyle : DEFAULT_PREFS.preferredStyle,
      focusAreas: sanitizeFocusAreas(parsed.focusAreas),
      lastCategory: asConsultationCategory(parsed.lastCategory),
      lastMethod: asConsultationMethod(parsed.lastMethod),
    }
  } catch {
    return { ...DEFAULT_PREFS }
  }
}

export const saveConsultationPreferences = (prefs: ConsultationPreferences): ConsultationPreferences => {
  ensureAnonymousUserId()
  const normalized: ConsultationPreferences = {
    preferredStyle: isPreferredStyle(prefs.preferredStyle) ? prefs.preferredStyle : 'professional',
    focusAreas: sanitizeFocusAreas(prefs.focusAreas),
    lastCategory: asConsultationCategory(prefs.lastCategory),
    lastMethod: asConsultationMethod(prefs.lastMethod),
  }
  localStorage.setItem(CONSULTATION_PREFS_STORAGE_KEY, JSON.stringify(normalized))
  return normalized
}
