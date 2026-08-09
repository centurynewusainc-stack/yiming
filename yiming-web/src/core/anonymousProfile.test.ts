import { beforeEach, describe, expect, it } from 'vitest'

import {
  ANON_PROFILE_STORAGE_KEY,
  getAnonymousBirthProfile,
  saveAnonymousBirthProfile,
} from './anonymousProfile'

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

describe('anonymousProfile', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('returns null when no profile is stored', () => {
    expect(getAnonymousBirthProfile()).toBeNull()
  })

  it('saves and reloads a birth profile for the anonymous user', () => {
    saveAnonymousBirthProfile({
      gender: 'female',
      birthDate: '1990-05-15',
      birthTime: '14:30',
      birthPlace: '上海',
    })

    expect(localStorage.getItem(ANON_PROFILE_STORAGE_KEY)).toBeTruthy()
    expect(getAnonymousBirthProfile()).toEqual({
      gender: 'female',
      birthDate: '1990-05-15',
      birthTime: '14:30',
      birthPlace: '上海',
    })
  })

  it('rejects invalid birth dates', () => {
    expect(() =>
      saveAnonymousBirthProfile({
        gender: 'male',
        birthDate: '1990/05/15',
        birthTime: '12:00',
      }),
    ).toThrow(/birthDate/)
  })

  it('drops punctuation-only birthPlace on save and load', () => {
    const saved = saveAnonymousBirthProfile({
      gender: 'female',
      birthDate: '1990-05-15',
      birthTime: '14:30',
      birthPlace: '————',
    })
    expect(saved.birthPlace).toBeUndefined()
    expect(getAnonymousBirthProfile()?.birthPlace).toBeUndefined()

    localStorage.setItem(
      ANON_PROFILE_STORAGE_KEY,
      JSON.stringify({
        gender: 'male',
        birthDate: '1988-01-02',
        birthTime: '08:00',
        birthPlace: '····',
      }),
    )
    expect(getAnonymousBirthProfile()).toEqual({
      gender: 'male',
      birthDate: '1988-01-02',
      birthTime: '08:00',
    })
  })
})
