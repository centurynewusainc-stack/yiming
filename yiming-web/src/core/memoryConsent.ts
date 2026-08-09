import type { MemoryEvent } from './memoryTimeline'

export const MEMORY_CONTEXT_CONSENT_KEY = 'yiming-memory-context-consent'
export const isMemoryContextEnabled = (): boolean => localStorage.getItem(MEMORY_CONTEXT_CONSENT_KEY) === 'enabled'
export const setMemoryContextEnabled = (enabled: boolean): void => localStorage.setItem(MEMORY_CONTEXT_CONSENT_KEY, enabled ? 'enabled' : 'disabled')
export const selectAuthorizedMemories = (events: MemoryEvent[], category: string, limit = 3): MemoryEvent[] =>
  events.filter((event) => event.userConfirmed !== false && event.category === category).slice(0, limit)
