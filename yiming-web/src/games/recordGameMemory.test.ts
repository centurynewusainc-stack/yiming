import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CONSULTATION_PREFS_STORAGE_KEY } from '../core/consultationPreferences'
import { MEMORY_TIMELINE_STORAGE_KEY } from '../core/memoryTimeline'
import { buildGameMemoryProgramHint, recordGameMemory } from './recordGameMemory'

const createLocalStorage = (): Storage => {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key)
    },
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
  }
}

describe('recordGameMemory', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: createLocalStorage(),
    })
  })

  it('appends memory and updates lastCategory/lastMethod preferences', () => {
    recordGameMemory({
      threadId: 'game_1',
      category: 'career',
      method: 'liuyao',
      title: '这次跳槽合适吗',
      createdAt: 100,
      programHint: '应期窗口 · 水雷屯',
    })

    const memory = JSON.parse(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY) ?? '[]') as Array<{
      category: string
      method: string
      programHint?: string
    }>
    expect(memory[0]?.category).toBe('career')
    expect(memory[0]?.method).toBe('liuyao')
    expect(memory[0]?.programHint).toBe('应期窗口 · 水雷屯')

    const prefs = JSON.parse(localStorage.getItem(CONSULTATION_PREFS_STORAGE_KEY) ?? '{}') as {
      lastCategory: string
      lastMethod: string
    }
    expect(prefs.lastCategory).toBe('career')
    expect(prefs.lastMethod).toBe('liuyao')
  })

  it('still writes memory when preference save throws', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const storage = localStorage as Storage & { setItem: Storage['setItem'] }
    const setItem = storage.setItem.bind(storage)
    storage.setItem = ((key: string, value: string) => {
      if (key === CONSULTATION_PREFS_STORAGE_KEY) {
        throw new Error('quota')
      }
      setItem(key, value)
    }) as Storage['setItem']

    expect(() =>
      recordGameMemory({
        threadId: 'game_2',
        category: 'wealth',
        method: 'qimen',
        title: '收益',
        createdAt: 2,
      }),
    ).not.toThrow()

    const memory = JSON.parse(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY) ?? '[]') as unknown[]
    expect(memory.length).toBe(1)
    expect(warnSpy).toHaveBeenCalled()
    warnSpy.mockRestore()
  })

  it('derives qimen memory hint from divination signals instead of blank duty door/chief shells', () => {
    recordGameMemory({
      threadId: 'game_qimen_blank_duty',
      category: 'career',
      method: 'qimen',
      title: '这次跳槽合适吗',
      createdAt: 150,
      divinationData: {
        dutyDoor: '   ',
        dutyChief: '',
        zhiFuPalace: 10,
        zhiShiPalace: 0,
        escapeType: 'yang',
        bureauNumber: 3,
      },
      question: '这次跳槽合适吗',
    })

    const memory = JSON.parse(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY) ?? '[]') as Array<{
      programHint?: string
    }>
    expect(memory[0]?.programHint).toBe('局数：阳遁3局')
    expect(memory[0]?.programHint).not.toMatch(/值使门|值符星/)
  })

  it('derives qimen duty door/chief hints from divination signals when present', () => {
    recordGameMemory({
      threadId: 'game_qimen_duty',
      category: 'career',
      method: 'qimen',
      title: '这次跳槽合适吗',
      createdAt: 160,
      divinationData: {
        dutyDoor: '开门',
        dutyChief: '天辅',
        zhiShiPalace: 3,
        zhiFuPalace: 8,
      },
      question: '这次跳槽合适吗',
    })

    const memory = JSON.parse(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY) ?? '[]') as Array<{
      programHint?: string
    }>
    expect(memory[0]?.programHint).toMatch(/值使门：开门/)
    expect(memory[0]?.programHint ?? '').toMatch(/开门/)
  })

  it('uses neutral intake when game question is punctuation-only', () => {
    const hint = buildGameMemoryProgramHint(
      'career',
      'liuyao',
      {
        originalHexagram: { name: '水雷屯' },
        changedHexagram: { name: '水火既济' },
        movingLines: [2],
        worldYao: 3,
        responseYao: 6,
      },
      '————',
    )
    expect(hint ?? '').not.toMatch(/————/)
    expect(hint).toBeTruthy()
  })

  it('does not invent dream core-image shells when keywords/fortune are blank', () => {
    recordGameMemory({
      threadId: 'game_dream_blank',
      category: 'dream',
      method: 'zhougong',
      title: '做了一个梦',
      createdAt: 175,
      divinationData: {
        keywords: [],
        fortune: '',
      },
      question: '做了一个梦',
    })

    const memory = JSON.parse(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY) ?? '[]') as Array<{
      programHint?: string
    }>
    expect(memory[0]?.programHint ?? '').not.toMatch(/^核心意象：/)
    expect(memory[0]?.programHint ?? '').not.toMatch(/核心意象：梦象/)
    expect(memory[0]?.programHint).toBeUndefined()
  })

  it('does not write programHint for blank palmistry/liuyao chart shells', () => {
    expect(
      buildGameMemoryProgramHint('fortune', 'palmistry', {
        lineSummary: '',
        lifeLine: '',
        headLine: '',
        heartLine: '',
      }),
    ).toBeUndefined()
    expect(buildGameMemoryProgramHint('career', 'liuyao', {})).toBeUndefined()
    expect(
      buildGameMemoryProgramHint('career', 'bazi', {
        skippedReason: '出生信息不完整或格式无效，暂不生成八字盘',
      }),
    ).toBeTruthy()
  })

  it('keeps palmistry-style fortune category even when lastCategory is relationship', () => {
    localStorage.setItem(
      CONSULTATION_PREFS_STORAGE_KEY,
      JSON.stringify({ preferredStyle: 'professional', focusAreas: [], lastCategory: 'relationship', lastMethod: 'liuyao' }),
    )

    recordGameMemory({
      threadId: 'game_palm',
      category: 'fortune',
      method: 'palmistry',
      title: '手相解盘',
      createdAt: 200,
      divinationData: {
        fileName: 'palm.jpg',
      },
    })

    const memory = JSON.parse(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY) ?? '[]') as Array<{
      category: string
      method: string
      programHint?: string
    }>
    expect(memory[0]?.category).toBe('fortune')
    expect(memory[0]?.method).toBe('palmistry')
    expect(memory[0]?.programHint ?? '').not.toBe('掌纹整体 · 节奏边界')
    expect(memory[0]?.programHint ?? '').not.toMatch(/^掌纹整体：\s*$/)

    const prefs = JSON.parse(localStorage.getItem(CONSULTATION_PREFS_STORAGE_KEY) ?? '{}') as {
      lastCategory: string
    }
    expect(prefs.lastCategory).toBe('fortune')
  })

  it('falls back punctuation-only game questions to neutral intake when deriving hints', () => {
    recordGameMemory({
      threadId: 'game_punct_q',
      category: 'career',
      method: 'liuyao',
      title: '————',
      createdAt: 250,
      divinationData: {
        originalHexagram: { name: '水雷屯' },
        changedHexagram: { name: '水火既济' },
        movingLines: [2],
        worldYao: 3,
        responseYao: 6,
      },
      question: '————',
    })

    const memory = JSON.parse(localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY) ?? '[]') as Array<{
      title: string
      programHint?: string
    }>
    expect(memory[0]?.title).toBe('咨询记录')
    expect(memory[0]?.programHint ?? '').not.toMatch(/————/)
  })
})
