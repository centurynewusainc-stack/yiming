import { beforeEach, describe, expect, it } from 'vitest'

import { addRecord, findRecordById, getAllRecords, getRecords, sanitizeHistoryRecord } from './history'
import { getItem } from './storage'
import { StorageKeys } from './types'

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

describe('sanitizeHistoryRecord', () => {
  it('drops blank and punctuation-only analysis shells', () => {
    expect(sanitizeHistoryRecord({
      id: 'r1',
      type: 'zhougong',
      timestamp: 1,
      data: {},
      master: null,
      analysis: '— · —',
    }).analysis).toBeUndefined()

    expect(sanitizeHistoryRecord({
      id: 'r2',
      type: 'liuyao',
      timestamp: 1,
      data: {},
      master: null,
      analysis: '   ',
    }).analysis).toBeUndefined()
  })

  it('keeps substantial analysis prose', () => {
    expect(sanitizeHistoryRecord({
      id: 'r3',
      type: 'qimen',
      timestamp: 1,
      data: {},
      master: null,
      analysis: '先看值使落宫，再小步验证入口。',
    }).analysis).toBe('先看值使落宫，再小步验证入口。')
  })
})

describe('history persistence gates blank analysis', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('preserves malformed history bytes and unrelated settings', async () => {
    localStorage.setItem(StorageKeys.DIVINATION_RECORDS, '{broken')
    localStorage.setItem(StorageKeys.SETTINGS, JSON.stringify({ theme: 'dark' }))

    await expect(getAllRecords()).resolves.toEqual([])
    expect(getItem<{ theme: string }>(StorageKeys.SETTINGS).data).toEqual({ theme: 'dark' })
    expect(localStorage.getItem(StorageKeys.DIVINATION_RECORDS)).toBe('{broken')
  })

  it('keeps the newest one hundred records per method', async () => {
    for (let index = 0; index < 105; index += 1) {
      await addRecord({
        id: `record-${index}`,
        type: 'liuyao',
        timestamp: index,
        data: {},
        master: null,
      })
    }

    const records = await getRecords('liuyao')
    expect(records).toHaveLength(100)
    expect(records[0]?.id).toBe('record-104')
    expect(records.at(-1)?.id).toBe('record-5')
  })

  it('does not persist punctuation-only analysis on write', async () => {
    await addRecord({
      id: 'blank_analysis',
      type: 'palmistry',
      timestamp: Date.now(),
      data: {},
      master: null,
      analysis: '—',
    })

    const records = await getRecords('palmistry')
    expect(records).toHaveLength(1)
    expect(records[0]?.analysis).toBeUndefined()

    const raw = JSON.parse(localStorage.getItem(StorageKeys.DIVINATION_RECORDS) || '{}')
    expect(raw.records.palmistry[0].analysis).toBeUndefined()
  })

  it('strips legacy blank analysis shells on read', async () => {
    localStorage.setItem(
      StorageKeys.DIVINATION_RECORDS,
      JSON.stringify({
        records: {
          zhougong: [
            {
              id: 'legacy_blank',
              type: 'zhougong',
              timestamp: 10,
              data: { keywords: ['飞'] },
              master: null,
              analysis: '· · ·',
            },
          ],
        },
        lastUpdated: 10,
      }),
    )

    const found = await findRecordById('legacy_blank')
    expect(found?.analysis).toBeUndefined()
    const listed = await getRecords('zhougong')
    expect(listed[0]?.analysis).toBeUndefined()
  })
})
