import type { DestinyTimeSignal } from '../types/destinyTime'

const STORAGE_KEY = 'yiming-time-signals-v1'

export const readLocalTimeSignals = (now = Date.now()): DestinyTimeSignal[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as unknown
    if (!Array.isArray(parsed)) return []
    return (parsed as DestinyTimeSignal[])
      .filter((item) => item && item.status !== 'dismissed' && item.status !== 'invalidated' && item.startsAt <= now && item.endsAt > now)
      .sort((left, right) => left.endsAt - right.endsAt)
  } catch { return [] }
}

export const replaceLocalTimeSignals = (signals: DestinyTimeSignal[]): DestinyTimeSignal[] => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(signals.slice(0, 30)))
  return readLocalTimeSignals()
}

export const dismissLocalTimeSignal = (id: string): DestinyTimeSignal[] => {
  const next = readLocalTimeSignals().filter((item) => item.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  return next
}
