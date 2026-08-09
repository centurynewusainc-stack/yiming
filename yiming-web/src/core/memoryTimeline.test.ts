import { beforeEach, describe, expect, it } from 'vitest'

import {
  MEMORY_TIMELINE_STORAGE_KEY,
  appendMemoryEvent,
  linkMemoryEventToAdvisorExperiment,
  listMemoryEvents,
} from './memoryTimeline'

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

describe('memoryTimeline', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('appends consultation events newest first', () => {
    appendMemoryEvent({
      threadId: 'thread_1',
      category: 'career',
      method: 'bazi',
      title: '事业方向',
      createdAt: 100,
      programHint: '日主甲木',
    })
    appendMemoryEvent({
      threadId: 'thread_2',
      category: 'relationship',
      method: 'liuyao',
      title: '关系判断',
      createdAt: 200,
    })

    expect(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY)).toBeTruthy()
    expect(listMemoryEvents()).toEqual([
      expect.objectContaining({ threadId: 'thread_2' }),
      expect.objectContaining({ threadId: 'thread_1', programHint: '日主甲木' }),
    ])
  })

  it('keeps events without programHint readable', () => {
    localStorage.setItem(
      MEMORY_TIMELINE_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'mem_old',
          threadId: 't1',
          category: 'wealth',
          method: 'qimen',
          title: '旧事件',
          createdAt: 1,
        },
      ]),
    )
    expect(listMemoryEvents()[0]).toEqual(
      expect.objectContaining({ title: '旧事件', threadId: 't1' }),
    )
    expect(listMemoryEvents()[0]?.programHint).toBeUndefined()
  })

  it('stores the reverse link from a life event to an advisor experiment',()=>{
    const event=appendMemoryEvent({threadId:'thread_link',category:'career',method:'bazi',title:'接受新工作',createdAt:400})
    expect(linkMemoryEventToAdvisorExperiment(event.id,'experiment_123')?.advisorExperimentIds).toEqual(['experiment_123'])
    expect(listMemoryEvents()[0]?.advisorExperimentIds).toEqual(['experiment_123'])
  })

  it('rewrites knowledge basis slugs to framework labels on write and read', () => {
    appendMemoryEvent({
      threadId: 'thread_knowledge',
      category: 'relationship',
      method: 'liuyao',
      title: '知识标记',
      createdAt: 300,
      programHint: '知识依据：liuyao.yingqi-window',
    })

    expect(listMemoryEvents()[0]?.programHint).toBe('知识框架：应期观察窗口')
    expect(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY)).not.toMatch(/liuyao\.yingqi-window/)

    localStorage.setItem(
      MEMORY_TIMELINE_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'mem_legacy',
          threadId: 't_legacy',
          category: 'career',
          method: 'bazi',
          title: '旧知识标记',
          createdAt: 1,
          programHint: '知识依据：bazi.day-master-strength',
        },
      ]),
    )
    expect(listMemoryEvents()[0]?.programHint).toBe('知识框架：日主强弱判断')
  })

  it('drops blank program signal shells on write and read', () => {
    appendMemoryEvent({
      threadId: 'thread_shell',
      category: 'dream',
      method: 'zhougong',
      title: '空壳线索',
      createdAt: 500,
      programHint: '核心意象：',
    })

    expect(listMemoryEvents()[0]?.programHint).toBeUndefined()
    expect(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY)).not.toMatch(/核心意象：/)

    localStorage.setItem(
      MEMORY_TIMELINE_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'mem_legacy_shell',
          threadId: 't_legacy_shell',
          category: 'dream',
          method: 'zhougong',
          title: '旧空壳线索',
          createdAt: 1,
          programHint: '伏吟：   ',
        },
      ]),
    )
    expect(listMemoryEvents()[0]?.programHint).toBeUndefined()
  })

  it('drops punctuation-only program hint shells', () => {
    appendMemoryEvent({
      threadId: 'thread_punct',
      category: 'relationship',
      method: 'liuyao',
      title: '仅标点线索',
      createdAt: 600,
      programHint: '用神：—',
    })
    expect(listMemoryEvents()[0]?.programHint).toBeUndefined()

    appendMemoryEvent({
      threadId: 'thread_bare',
      category: 'relationship',
      method: 'liuyao',
      title: '裸标点',
      createdAt: 601,
      programHint: '—',
    })
    expect(listMemoryEvents().find((item) => item.threadId === 'thread_bare')?.programHint).toBeUndefined()
  })

  it('strips knowledge basis snippets from event titles on write and read', () => {
    appendMemoryEvent({
      threadId: 'thread_title',
      category: 'relationship',
      method: 'liuyao',
      title: '关系判断。知识依据：liuyao.yingqi-window',
      createdAt: 400,
    })

    expect(listMemoryEvents()[0]?.title).toBe('关系判断。')
    expect(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY)).not.toMatch(/知识依据：/)

    localStorage.setItem(
      MEMORY_TIMELINE_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'mem_legacy_title',
          threadId: 't_legacy_title',
          category: 'career',
          method: 'bazi',
          title: '旧标题。知识依据：bazi.day-master-strength',
          createdAt: 1,
        },
      ]),
    )
    expect(listMemoryEvents()[0]?.title).toBe('旧标题。')
  })

  it('falls back punctuation-only event titles to 咨询记录', () => {
    appendMemoryEvent({
      threadId: 'thread_punct_title',
      category: 'relationship',
      method: 'liuyao',
      title: '—',
      createdAt: 402,
    })
    expect(listMemoryEvents().find((item) => item.threadId === 'thread_punct_title')?.title).toBe(
      '咨询记录',
    )

    localStorage.setItem(
      MEMORY_TIMELINE_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'mem_legacy_punct',
          threadId: 't_legacy_punct',
          category: 'relationship',
          method: 'liuyao',
          title: '···',
          createdAt: 403,
        },
      ]),
    )
    expect(listMemoryEvents()[0]?.title).toBe('咨询记录')
  })
})
