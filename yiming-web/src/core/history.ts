import type { DivinationRecord } from '../types'
import { readSubstantialChartString } from '../games/shared/chartString'
import { getItem, isStorageAvailable, removeItem, setItem } from './storage'
import { StorageKeys } from './types'

type HistoryEnvelope = {
  records: Record<string, DivinationRecord[]>
  lastUpdated: number
}

const MAX_PER_METHOD = 100
const EMPTY_ENVELOPE = (): HistoryEnvelope => ({ records: {}, lastUpdated: Date.now() })

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isRecord = (value: unknown): value is DivinationRecord => {
  if (!isObject(value)) return false
  return typeof value.id === 'string'
    && typeof value.type === 'string'
    && typeof value.timestamp === 'number'
    && isObject(value.data)
    && (value.master === null || isObject(value.master))
}

const parseEnvelope = (value: unknown): HistoryEnvelope | null => {
  if (!isObject(value) || !isObject(value.records)) return null
  const records: Record<string, DivinationRecord[]> = {}

  for (const [method, candidates] of Object.entries(value.records)) {
    if (!Array.isArray(candidates)) continue
    records[method] = candidates.filter(isRecord)
  }

  return {
    records,
    lastUpdated: typeof value.lastUpdated === 'number' ? value.lastUpdated : Date.now(),
  }
}

const readEnvelope = (): HistoryEnvelope => {
  const result = getItem<unknown>(StorageKeys.DIVINATION_RECORDS)
  if (!result.success || result.data === undefined) return EMPTY_ENVELOPE()
  return parseEnvelope(result.data) ?? EMPTY_ENVELOPE()
}

const writeEnvelope = (envelope: HistoryEnvelope): void => {
  const result = setItem(StorageKeys.DIVINATION_RECORDS, {
    ...envelope,
    lastUpdated: Date.now(),
  })
  if (!result.success) throw new Error(result.error || '保存历史记录失败')
}

export const sanitizeHistoryRecord = (record: DivinationRecord): DivinationRecord => {
  if (record.analysis == null) return record
  const analysis = readSubstantialChartString(record.analysis)
  if (analysis === record.analysis) return record
  return analysis ? { ...record, analysis } : { ...record, analysis: undefined }
}

export async function addRecord(record: DivinationRecord): Promise<void> {
  try {
    const envelope = readEnvelope()
    const clean = sanitizeHistoryRecord(record)
    const existing = envelope.records[clean.type] ?? []
    envelope.records[clean.type] = [clean, ...existing].slice(0, MAX_PER_METHOD)
    writeEnvelope(envelope)
  } catch {
    throw new Error('保存占卜记录失败')
  }
}

export async function getRecords(type: string): Promise<DivinationRecord[]> {
  return (readEnvelope().records[type] ?? []).map(sanitizeHistoryRecord)
}

export async function getAllRecords(): Promise<DivinationRecord[]> {
  return Object.values(readEnvelope().records)
    .flatMap((records) => records.map(sanitizeHistoryRecord))
    .sort((left, right) => right.timestamp - left.timestamp)
}

export async function clearHistory(type?: string): Promise<void> {
  if (!type) {
    const result = removeItem(StorageKeys.DIVINATION_RECORDS)
    if (!result.success) throw new Error(result.error || '清除历史记录失败')
    return
  }

  const envelope = readEnvelope()
  delete envelope.records[type]
  writeEnvelope(envelope)
}

export async function forceCleanAllHistory(): Promise<{ success: boolean; error?: string }> {
  const legacyKeys = [
    'divination-history',
    'zhouwenwang-history',
    'yiming-history',
    'divination_history',
    'zhouwenwang_records',
    'yiming_records',
    'history',
    'records',
  ]

  try {
    const result = removeItem(StorageKeys.DIVINATION_RECORDS)
    if (!result.success) throw new Error(result.error)
    for (const key of legacyKeys) localStorage.removeItem(key)
    return { success: true }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : '强制清除历史记录失败' }
  }
}

export async function getHistoryStats(): Promise<{
  totalRecords: number
  recordsByType: Record<string, number>
  oldestRecord?: DivinationRecord
  newestRecord?: DivinationRecord
}> {
  const envelope = readEnvelope()
  const recordsByType = Object.fromEntries(
    Object.entries(envelope.records).map(([type, records]) => [type, records.length]),
  )
  const ordered = Object.values(envelope.records)
    .flat()
    .sort((left, right) => left.timestamp - right.timestamp)

  return {
    totalRecords: ordered.length,
    recordsByType,
    ...(ordered[0] ? { oldestRecord: sanitizeHistoryRecord(ordered[0]) } : {}),
    ...(ordered.at(-1) ? { newestRecord: sanitizeHistoryRecord(ordered.at(-1)!) } : {}),
  }
}

export async function findRecordById(id: string): Promise<DivinationRecord | null> {
  for (const records of Object.values(readEnvelope().records)) {
    const match = records.find((record) => record.id === id)
    if (match) return sanitizeHistoryRecord(match)
  }
  return null
}

export async function deleteRecord(id: string): Promise<boolean> {
  const envelope = readEnvelope()
  let changed = false

  for (const [type, records] of Object.entries(envelope.records)) {
    const next = records.filter((record) => record.id !== id)
    if (next.length !== records.length) {
      envelope.records[type] = next
      changed = true
    }
  }

  if (changed) writeEnvelope(envelope)
  return changed
}

export function isHistoryAvailable(): boolean {
  return isStorageAvailable()
}
