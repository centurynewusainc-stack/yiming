import type { ConsultationBirthInfo } from '../consultation/types'
import { getAnonymousBirthProfile } from './anonymousProfile'
import { publicPreview } from './publicPreview'
import { publicPreviewBirthProfile } from './publicPreviewCase'

export const selectActiveBirthProfile = (
  previewEnabled: boolean,
  storedProfile: ConsultationBirthInfo | null,
): ConsultationBirthInfo | null => previewEnabled ? publicPreviewBirthProfile : storedProfile

export const getActiveBirthProfile = (): ConsultationBirthInfo | null =>
  publicPreview.enabled
    ? publicPreviewBirthProfile
    : selectActiveBirthProfile(false, getAnonymousBirthProfile())
