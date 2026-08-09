import { beforeEach, describe, expect, it } from 'vitest'
import { readMethodQualityMetrics, recordMethodQualityOutcome } from './qualityMetrics'

const rows = new Map<string, string>()
const storage = { get length() { return rows.size }, clear: () => rows.clear(), getItem: (key: string) => rows.get(key) ?? null, key: (index: number) => [...rows.keys()][index] ?? null, removeItem: (key: string) => rows.delete(key), setItem: (key: string, value: string) => rows.set(key, value) } satisfies Storage
Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
describe('method quality counters', () => {
  beforeEach(() => localStorage.clear())
  it('accumulates fallback, deterministic and blank rejection outcomes', () => {
    recordMethodQualityOutcome('bazi', { fallback: true, deterministic: false, blankRejected: true })
    recordMethodQualityOutcome('bazi', { fallback: false, deterministic: true, blankRejected: false })
    expect(readMethodQualityMetrics().bazi).toEqual({ total: 2, fallback: 1, deterministic: 1, blankRejected: 1 })
  })
})
