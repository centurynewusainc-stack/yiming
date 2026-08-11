import { describe, expect, it } from 'vitest'
import type { ConsultationBirthInfo } from '../consultation/types'
import { publicPreviewBirthProfile } from './publicPreviewCase'
import { selectActiveBirthProfile } from './activeBirthProfile'

describe('active birth profile selection', () => {
  const storedProfile: ConsultationBirthInfo = {
    gender: 'female',
    birthDate: '1995-08-15',
    birthTime: '10:30',
    birthPlace: '北京，中国',
  }

  it('always selects the versioned public case in preview mode', () => {
    expect(selectActiveBirthProfile(true, storedProfile)).toEqual(publicPreviewBirthProfile)
  })

  it('preserves the stored profile outside preview mode', () => {
    expect(selectActiveBirthProfile(false, storedProfile)).toBe(storedProfile)
  })

  it('preserves the empty state outside preview mode', () => {
    expect(selectActiveBirthProfile(false, null)).toBeNull()
  })
})
