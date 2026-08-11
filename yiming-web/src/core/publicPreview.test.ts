import { describe, expect, it } from 'vitest'
import { publicPreview, isPublicPreviewRoute } from './publicPreview'
import { publicPreviewBirthProfile, publicPreviewCase } from './publicPreviewCase'
import { PUBLIC_PREVIEW_INSIGHTS } from './publicPreviewInsights'

describe('public preview contract', () => {
  it('allows exactly the six reviewed product routes', () => {
    expect([...publicPreview.publicRoutes]).toEqual([
      '/',
      '/destiny',
      '/forecast',
      '/advisor/career',
      '/advisor/relationship',
      '/advisor/conversations',
    ])
    expect(isPublicPreviewRoute('/forecast?year=2026')).toBe(true)
    expect(isPublicPreviewRoute('/records')).toBe(false)
  })

  it('keeps the Einstein source facts and mean-solar time policy together', () => {
    expect(publicPreviewCase.id).toBe('albert-einstein-v1')
    expect(publicPreviewBirthProfile).toMatchObject({
      birthDate: '1879-03-14',
      birthTime: '11:30',
      birthPlace: '乌尔姆，德国',
      preciseBirth: {
        clockPolicy: 'mean-solar',
        resolvedUtc: '1879-03-14T10:50:00.000Z',
        location: { latitude: 48.4011, longitude: 9.9876 },
      },
    })
  })

  it('ships six reviewed insights with one calculation version and sources', () => {
    expect(PUBLIC_PREVIEW_INSIGHTS.map((item) => item.topic)).toEqual([
      'natal',
      'career',
      'wealth',
      'relationship',
      'family',
      'fortune',
    ])
    expect(new Set(PUBLIC_PREVIEW_INSIGHTS.map((item) => item.calculationVersion)).size).toBe(1)
    expect(PUBLIC_PREVIEW_INSIGHTS.every((item) => item.sourceRefs.length > 0)).toBe(true)
    expect(PUBLIC_PREVIEW_INSIGHTS.every((item) => item.promptVersion && item.modelId)).toBe(true)
  })
})
