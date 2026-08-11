import type { ConsultationBirthInfo } from '../consultation/types'

export type PublicSourceRef = Readonly<{
  label: string
  url: string
}>

const sourceRefs = Object.freeze([
  {
    label: 'Astro-Databank：Albert Einstein（出生证记录 AA）',
    url: 'https://www.astro.com/astro-databank/Einstein%2C_Albert',
  },
  {
    label: 'Nobel Prize：Albert Einstein Biographical',
    url: 'https://www.nobelprize.org/prizes/physics/1921/einstein/biographical/',
  },
] as const)

export const publicPreviewCase = Object.freeze({
  id: 'albert-einstein-v1' as const,
  displayName: '阿尔伯特·爱因斯坦',
  birthDate: '1879-03-14',
  birthTime: '11:30',
  timeStandard: 'LMT' as const,
  birthPlace: '乌尔姆，德国',
  latitude: 48.4011,
  longitude: 9.9876,
  timezoneId: 'Europe/Berlin',
  sourceRefs,
  capturedAt: '2026-08-11T00:00:00.000Z',
  calculationVersion: 'yiming-deterministic-2026.08',
})

export const publicPreviewBirthProfile: ConsultationBirthInfo = Object.freeze({
  gender: 'male' as const,
  birthDate: publicPreviewCase.birthDate,
  birthTime: publicPreviewCase.birthTime,
  birthPlace: publicPreviewCase.birthPlace,
  preciseBirth: Object.freeze({
    localDate: publicPreviewCase.birthDate,
    localTime: publicPreviewCase.birthTime,
    timePrecision: 'exact' as const,
    location: Object.freeze({
      name: publicPreviewCase.birthPlace,
      latitude: publicPreviewCase.latitude,
      longitude: publicPreviewCase.longitude,
      source: 'imported' as const,
      precision: 'city' as const,
    }),
    timezoneId: publicPreviewCase.timezoneId,
    resolvedUtc: '1879-03-14T10:50:00.000Z',
    utcOffsetMinutes: 40,
    clockPolicy: 'mean-solar' as const,
    tzdbVersion: 'historical-source-lmt-v1',
    conversionTrace: [
      '原始记录：1879-03-14 11:30，乌尔姆当地平太阳时（LMT）',
      '乌尔姆经度：东经 9.9876°',
      '地方平太阳时比 UTC 约快 40 分钟',
      '换算结果：1879-03-14T10:50:00.000Z',
    ],
  }),
})
