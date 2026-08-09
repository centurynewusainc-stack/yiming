import { beforeEach, describe, expect, it } from 'vitest'

import {
  CONSULTATION_PREFS_STORAGE_KEY,
  getConsultationPreferences,
  saveConsultationPreferences,
} from './consultationPreferences'

const createLocalStorage = (): Storage => {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => store.delete(key),
    setItem: (key: string, value: string) => store.set(key, value),
  }
}

Object.defineProperty(globalThis, 'localStorage', {
  value: createLocalStorage(),
  configurable: true,
})

describe('consultationPreferences', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('returns empty defaults when missing', () => {
    expect(getConsultationPreferences()).toEqual({
      preferredStyle: 'professional',
      focusAreas: [],
      lastCategory: null,
      lastMethod: null,
    })
  })

  it('persists preferences for later prefill', () => {
    saveConsultationPreferences({
      preferredStyle: 'gentle',
      focusAreas: ['行动建议', '风险提醒'],
      lastCategory: 'career',
      lastMethod: 'qimen',
    })

    expect(localStorage.getItem(CONSULTATION_PREFS_STORAGE_KEY)).toBeTruthy()
    expect(getConsultationPreferences()).toEqual({
      preferredStyle: 'gentle',
      focusAreas: ['行动建议', '风险提醒'],
      lastCategory: 'career',
      lastMethod: 'qimen',
    })
  })

  it('drops blank and punctuation-only focus areas on save and load', () => {
    const saved = saveConsultationPreferences({
      preferredStyle: 'professional',
      focusAreas: ['行动建议', '————', '   ', '····', '风险提醒', '行动建议'],
      lastCategory: 'relationship',
      lastMethod: 'liuyao',
    })
    expect(saved.focusAreas).toEqual(['行动建议', '风险提醒'])

    localStorage.setItem(
      CONSULTATION_PREFS_STORAGE_KEY,
      JSON.stringify({
        preferredStyle: 'deep',
        focusAreas: ['———', '边界提醒', ''],
        lastCategory: 'wealth',
        lastMethod: 'bazi',
      }),
    )
    expect(getConsultationPreferences().focusAreas).toEqual(['边界提醒'])
  })
})
