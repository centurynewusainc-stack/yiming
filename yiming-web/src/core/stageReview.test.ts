import { describe, expect, it } from 'vitest'
import { buildStageReview, readManualReviewReminder, scheduleManualReview } from './stageReview'

const rows = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', { value: { get length() { return rows.size }, clear: () => rows.clear(), getItem: (key: string) => rows.get(key) ?? null, key: (index: number) => [...rows.keys()][index] ?? null, removeItem: (key: string) => rows.delete(key), setItem: (key: string, value: string) => rows.set(key, value) } satisfies Storage, configurable: true })

describe('stage review', () => {
  it('summarizes only the latest 30 days', () => {
    const now = 2_000_000_000_000
    const events = [{ id: '1', threadId: 't1', category: 'career' as const, method: 'bazi' as const, title: '事业推进', createdAt: now - 1000 }, { id: '2', threadId: 't2', category: 'wealth' as const, method: 'liuyao' as const, title: '旧记录', createdAt: now - 40 * 86400000 }]
    expect(buildStageReview(events, now)).toMatchObject({ eventCount: 1, categories: ['career'] })
  })
  it('persists a user-created review reminder', () => {
    localStorage.clear()
    const remindAt = scheduleManualReview(7)
    expect(readManualReviewReminder()).toBe(remindAt)
    expect(remindAt).toBeGreaterThan(Date.now())
  })
})
