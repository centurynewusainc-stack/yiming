import { ensureAnonymousUserId } from './anonymousUser'
import {
  isBlankProgramSignalShell,
  isKnowledgeBasisSignal,
  sanitizeDisplayProse,
  toSanitizedKnowledgeFrameworkLabel,
} from '../consultation/programSignals'
import { hasSubstantialChartText } from '../games/shared/chartString'
import { asConsultationCategory, asConsultationMethod } from '../consultation/reportTemplate'
import type { ConsultationCategory, ConsultationMethod } from '../consultation/types'
import { isCloudProfileAvailable, saveCloudMemoryEvent } from './trustedDataApi'

export const MEMORY_TIMELINE_STORAGE_KEY = 'yiming-memory-timeline'

export type MemoryEvent = {
  id: string
  threadId: string
  category: ConsultationCategory
  method: ConsultationMethod
  title: string
  createdAt: number
  /** 程序盘面首条线索（可选，旧事件可缺） */
  programHint?: string
  source?: 'consultation' | 'game' | 'user'
  userConfirmed?: boolean
  advisorExperimentIds?: string[]
}

const sanitizeStoredProgramHint = (hint: unknown): string | undefined => {
  if (typeof hint !== 'string' || !hint.trim()) return undefined
  const trimmed = hint.trim()
  if (!hasSubstantialChartText(trimmed)) return undefined
  if (isBlankProgramSignalShell(trimmed)) return undefined
  if (isKnowledgeBasisSignal(trimmed) || trimmed.startsWith('知识框架：')) {
    return toSanitizedKnowledgeFrameworkLabel(trimmed) ?? undefined
  }
  return trimmed
}

export const listMemoryEvents = (): MemoryEvent[] => {
  const raw = localStorage.getItem(MEMORY_TIMELINE_STORAGE_KEY)
  if (!raw) return []

  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []

    return parsed
      .flatMap((item): MemoryEvent[] => {
        if (!item || typeof item !== 'object') return []
        const row = item as Partial<MemoryEvent>
        const category = asConsultationCategory(row.category)
        const method = asConsultationMethod(row.method)
        if (
          typeof row.id !== 'string' ||
          typeof row.threadId !== 'string' ||
          !category ||
          !method ||
          typeof row.title !== 'string' ||
          typeof row.createdAt !== 'number'
        ) {
          return []
        }
        const programHint = sanitizeStoredProgramHint(row.programHint)
        return [
          {
            id: row.id,
            threadId: row.threadId,
            category,
            method,
            title: sanitizeDisplayProse(row.title) || '咨询记录',
            createdAt: row.createdAt,
            ...(programHint ? { programHint } : {}),
            source: row.source === 'game' || row.source === 'user' ? row.source : 'consultation',
            userConfirmed: row.userConfirmed !== false,
            advisorExperimentIds: Array.isArray(row.advisorExperimentIds) ? row.advisorExperimentIds.filter((value): value is string => typeof value === 'string' && /^[A-Za-z0-9_-]{3,160}$/.test(value)).slice(0, 20) : [],
          },
        ]
      })
      .sort((left, right) => right.createdAt - left.createdAt)
  } catch {
    return []
  }
}

export const appendMemoryEvent = (
  input: Omit<MemoryEvent, 'id'> & { id?: string },
): MemoryEvent => {
  ensureAnonymousUserId()
  const programHint = sanitizeStoredProgramHint(input.programHint)
  const event: MemoryEvent = {
    id: input.id ?? `mem_${input.threadId}`,
    threadId: input.threadId,
    category: input.category,
    method: input.method,
    title: sanitizeDisplayProse(input.title) || '咨询记录',
    createdAt: input.createdAt,
    ...(programHint ? { programHint } : {}),
    source: input.source ?? (input.threadId.startsWith('game_') ? 'game' : 'consultation'),
    userConfirmed: input.userConfirmed !== false,
    advisorExperimentIds: Array.isArray(input.advisorExperimentIds) ? [...new Set(input.advisorExperimentIds)].slice(0, 20) : [],
  }

  const next = [event, ...listMemoryEvents().filter((item) => item.id !== event.id)].slice(0, 100)
  localStorage.setItem(MEMORY_TIMELINE_STORAGE_KEY, JSON.stringify(next))
  if (isCloudProfileAvailable()) void saveCloudMemoryEvent(event).catch(() => undefined)
  return event
}

export const mergeMemoryEvents = (events: MemoryEvent[]): MemoryEvent[] => {
  const byId = new Map(listMemoryEvents().map((event) => [event.id, event]))
  for (const event of events) if (event?.id) byId.set(event.id, event)
  const next = [...byId.values()].sort((a, b) => b.createdAt - a.createdAt).slice(0, 100)
  localStorage.setItem(MEMORY_TIMELINE_STORAGE_KEY, JSON.stringify(next))
  return listMemoryEvents()
}

export const deleteMemoryEvent = (id: string): void => {
  localStorage.setItem(MEMORY_TIMELINE_STORAGE_KEY, JSON.stringify(listMemoryEvents().filter((event) => event.id !== id)))
}

export const setMemoryEventConfirmation = (id: string, userConfirmed: boolean): MemoryEvent | null => {
  const event = listMemoryEvents().find((item) => item.id === id)
  if (!event) return null
  return appendMemoryEvent({ ...event, userConfirmed })
}

export const linkMemoryEventToAdvisorExperiment = (memoryEventId:string, experimentId:string):MemoryEvent|null => {
  const event=listMemoryEvents().find((item)=>item.id===memoryEventId); if(!event||!/^[A-Za-z0-9_-]{3,160}$/.test(experimentId))return null
  return appendMemoryEvent({...event,advisorExperimentIds:[...new Set([...(event.advisorExperimentIds||[]),experimentId])]})
}
