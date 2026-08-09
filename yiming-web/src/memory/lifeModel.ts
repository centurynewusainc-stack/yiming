import { asConsultationCategory } from '../consultation/reportTemplate'
import { sanitizeDisplayProse } from '../consultation/programSignals'
import type { ConsultationCategory } from '../consultation/types'

export const LIFE_OBJECTS_STORAGE_KEY = 'yiming-life-objects'

export type LifeObjectKind = 'event' | 'decision' | 'goal' | 'outcome' | 'reflection'
export type LifeObjectStatus = 'active' | 'completed' | 'archived'
export type LifeObjectSource = 'user' | 'consultation' | 'import'
export type LifeObjectSensitivity = 'standard' | 'sensitive'

export type LifeObject = {
  id: string
  kind: LifeObjectKind
  category?: ConsultationCategory
  title: string
  detail: string
  status: LifeObjectStatus
  source: LifeObjectSource
  sourceRef?: string
  sensitivity: LifeObjectSensitivity
  userConfirmed: boolean
  allowContext: boolean
  occurredAt?: number
  validFrom?: number
  validUntil?: number
  createdAt: number
  updatedAt: number
}

const KINDS = new Set<LifeObjectKind>(['event', 'decision', 'goal', 'outcome', 'reflection'])
const STATUSES = new Set<LifeObjectStatus>(['active', 'completed', 'archived'])
const SOURCES = new Set<LifeObjectSource>(['user', 'consultation', 'import'])
const SENSITIVITIES = new Set<LifeObjectSensitivity>(['standard', 'sensitive'])
const readTime = (value: unknown): number | undefined => typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined

export const normalizeLifeObject = (value: unknown): LifeObject | null => {
  if (!value || typeof value !== 'object') return null
  const row = value as Partial<LifeObject>
  if (typeof row.id !== 'string' || !KINDS.has(row.kind as LifeObjectKind)) return null
  const title = sanitizeDisplayProse(row.title) || ''
  if (!title) return null
  const category = asConsultationCategory(row.category)
  const createdAt = readTime(row.createdAt)
  const updatedAt = readTime(row.updatedAt)
  if (!createdAt || !updatedAt) return null
  return {
    id: row.id,
    kind: row.kind as LifeObjectKind,
    ...(category ? { category } : {}),
    title,
    detail: sanitizeDisplayProse(row.detail) || '',
    status: STATUSES.has(row.status as LifeObjectStatus) ? row.status as LifeObjectStatus : 'active',
    source: SOURCES.has(row.source as LifeObjectSource) ? row.source as LifeObjectSource : 'user',
    ...(sanitizeDisplayProse(row.sourceRef) ? { sourceRef: sanitizeDisplayProse(row.sourceRef) } : {}),
    sensitivity: SENSITIVITIES.has(row.sensitivity as LifeObjectSensitivity) ? row.sensitivity as LifeObjectSensitivity : 'standard',
    userConfirmed: row.userConfirmed !== false,
    allowContext: row.allowContext === true,
    ...(readTime(row.occurredAt) ? { occurredAt: readTime(row.occurredAt) } : {}),
    ...(readTime(row.validFrom) ? { validFrom: readTime(row.validFrom) } : {}),
    ...(readTime(row.validUntil) ? { validUntil: readTime(row.validUntil) } : {}),
    createdAt,
    updatedAt,
  }
}

export const listLifeObjects = (): LifeObject[] => {
  const raw = localStorage.getItem(LIFE_OBJECTS_STORAGE_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      const normalized = normalizeLifeObject(item)
      return normalized ? [normalized] : []
    }).sort((left, right) => right.updatedAt - left.updatedAt)
  } catch {
    return []
  }
}

const persist = (items: LifeObject[]): LifeObject[] => {
  const next = items.sort((left, right) => right.updatedAt - left.updatedAt).slice(0, 300)
  localStorage.setItem(LIFE_OBJECTS_STORAGE_KEY, JSON.stringify(next))
  return next
}

const createId = (): string => `life_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`

export const upsertLifeObject = (input: Partial<LifeObject> & Pick<LifeObject, 'kind' | 'title'>): LifeObject => {
  const current = input.id ? listLifeObjects().find((item) => item.id === input.id) : undefined
  const now = Date.now()
  const item = normalizeLifeObject({
    ...current,
    ...input,
    id: input.id ?? createId(),
    detail: input.detail ?? current?.detail ?? '',
    status: input.status ?? current?.status ?? 'active',
    source: input.source ?? current?.source ?? 'user',
    sensitivity: input.sensitivity ?? current?.sensitivity ?? 'standard',
    userConfirmed: input.userConfirmed ?? current?.userConfirmed ?? true,
    allowContext: input.allowContext ?? current?.allowContext ?? false,
    createdAt: current?.createdAt ?? input.createdAt ?? now,
    updatedAt: now,
  })
  if (!item) throw new Error('人生对象内容不完整')
  persist([item, ...listLifeObjects().filter((existing) => existing.id !== item.id)])
  return item
}

export const mergeLifeObjects = (items: LifeObject[]): LifeObject[] => {
  const byId = new Map(listLifeObjects().map((item) => [item.id, item]))
  for (const value of items) {
    const item = normalizeLifeObject(value)
    const current = item ? byId.get(item.id) : undefined
    if (item && (!current || item.updatedAt >= current.updatedAt)) byId.set(item.id, item)
  }
  return persist([...byId.values()])
}

export const deleteLifeObject = (id: string): LifeObject[] => persist(listLifeObjects().filter((item) => item.id !== id))

export const selectLifeContextObjects = (
  items: LifeObject[],
  category: ConsultationCategory,
  limit = 3,
  now = Date.now(),
): LifeObject[] => items
  .filter((item) => item.userConfirmed && item.allowContext && item.status !== 'archived')
  .filter((item) => !item.validFrom || item.validFrom <= now)
  .filter((item) => !item.validUntil || item.validUntil >= now)
  .filter((item) => !item.category || item.category === category)
  .sort((left, right) => {
    const categoryDelta = Number(right.category === category) - Number(left.category === category)
    return categoryDelta || (right.occurredAt ?? right.updatedAt) - (left.occurredAt ?? left.updatedAt)
  })
  .slice(0, limit)

export const lifeObjectKindLabel = (kind: LifeObjectKind): string => ({
  event: '人生事件',
  decision: '关键决策',
  goal: '目标',
  outcome: '结果',
  reflection: '复盘',
})[kind]
