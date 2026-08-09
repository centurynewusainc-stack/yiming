import { describe, expect, it } from 'vitest'
import { selectAuthorizedMemories } from './memoryConsent'

describe('authorized memory selection', () => {
  it('uses only confirmed memories from the same category', () => {
    const events = [
      { id: 'a', threadId: 'a', category: 'career' as const, method: 'bazi' as const, title: '可引用', createdAt: 3, userConfirmed: true },
      { id: 'b', threadId: 'b', category: 'career' as const, method: 'bazi' as const, title: '已关闭', createdAt: 2, userConfirmed: false },
      { id: 'c', threadId: 'c', category: 'wealth' as const, method: 'liuyao' as const, title: '不同议题', createdAt: 1, userConfirmed: true },
    ]
    expect(selectAuthorizedMemories(events, 'career')).toEqual([events[0]])
  })
})
