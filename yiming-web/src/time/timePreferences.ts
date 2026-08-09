import type { DestinyTimeSignal } from '../types/destinyTime'

export type TimeFrequency = 'off' | 'stage' | 'weekly' | 'daily'
export type TimePreferences = {
  frequency: TimeFrequency
  notificationsEnabled: boolean
  quietStart: number
  quietEnd: number
  timezone: 'Asia/Shanghai'
  updatedAt?: number
}

const STORAGE_KEY = 'yiming-time-preferences-v1'
const LAST_NOTIFICATION_KEY = 'yiming-time-last-notification-v1'
export const DEFAULT_TIME_PREFERENCES: TimePreferences = {
  frequency: 'weekly', notificationsEnabled: false, quietStart: 22, quietEnd: 8, timezone: 'Asia/Shanghai',
}

export const readTimePreferences = (): TimePreferences => {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as Partial<TimePreferences>
    const frequency = ['off', 'stage', 'weekly', 'daily'].includes(value.frequency || '') ? value.frequency as TimeFrequency : 'weekly'
    return {
      frequency,
      notificationsEnabled: value.notificationsEnabled === true && frequency !== 'off',
      quietStart: Number.isInteger(value.quietStart) && Number(value.quietStart) >= 0 && Number(value.quietStart) <= 23 ? Number(value.quietStart) : 22,
      quietEnd: Number.isInteger(value.quietEnd) && Number(value.quietEnd) >= 0 && Number(value.quietEnd) <= 23 ? Number(value.quietEnd) : 8,
      timezone: 'Asia/Shanghai',
      ...(typeof value.updatedAt === 'number' ? { updatedAt: value.updatedAt } : {}),
    }
  } catch { return DEFAULT_TIME_PREFERENCES }
}

export const saveTimePreferences = (value: TimePreferences): TimePreferences => {
  const next = { ...value, notificationsEnabled: value.notificationsEnabled && value.frequency !== 'off', timezone: 'Asia/Shanghai' as const, updatedAt: Date.now() }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  return next
}

export const selectCadenceSignal = (signals: DestinyTimeSignal[], frequency: TimeFrequency): DestinyTimeSignal | null => {
  if (frequency === 'off') return null
  if (frequency === 'daily') return signals.find((item) => item.signalType === 'action') ?? signals[0] ?? null
  if (frequency === 'weekly') return signals.find((item) => item.window === '7d') ?? signals[0] ?? null
  return signals.find((item) => item.window === '90d') ?? signals[0] ?? null
}

const shanghaiHour = (now: Date): number => Number(new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Shanghai', hour: '2-digit', hourCycle: 'h23',
}).format(now))

export const isQuietTime = (preferences: TimePreferences, now = new Date()): boolean => {
  const hour = shanghaiHour(now)
  if (preferences.quietStart === preferences.quietEnd) return false
  return preferences.quietStart > preferences.quietEnd
    ? hour >= preferences.quietStart || hour < preferences.quietEnd
    : hour >= preferences.quietStart && hour < preferences.quietEnd
}

const cadenceBucket = (frequency: TimeFrequency, now: number): string => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(now))
  const read = (type: 'year' | 'month' | 'day') => Number(parts.find((part) => part.type === type)?.value ?? 0)
  const dayNumber = Math.floor(Date.UTC(read('year'), read('month') - 1, read('day')) / (24 * 60 * 60 * 1000))
  const bucket = frequency === 'daily' ? dayNumber : frequency === 'weekly' ? Math.floor(dayNumber / 7) : Math.floor(dayNumber / 30)
  return `${frequency}:${bucket}`
}

export const requestTimeNotificationPermission = async (): Promise<boolean> => {
  if (typeof Notification === 'undefined') return false
  const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
  return permission === 'granted'
}

export const maybeShowDueTimeNotification = async (
  signals: DestinyTimeSignal[],
  preferences: TimePreferences,
  now = Date.now(),
): Promise<boolean> => {
  if (!preferences.notificationsEnabled || preferences.frequency === 'off' || typeof Notification === 'undefined' || Notification.permission !== 'granted' || isQuietTime(preferences, new Date(now))) return false
  const signal = selectCadenceSignal(signals, preferences.frequency)
  if (!signal) return false
  const bucket = cadenceBucket(preferences.frequency, now)
  if (localStorage.getItem(LAST_NOTIFICATION_KEY) === bucket) return false
  const registration = 'serviceWorker' in navigator && navigator.serviceWorker.controller ? await navigator.serviceWorker.ready : null
  if (registration) {
    await registration.showNotification(preferences.frequency === 'daily' ? '易明 · 今天只做这一步' : preferences.frequency === 'weekly' ? '易明 · 本周节奏' : '易明 · 阶段回顾', {
      body: signal.title,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'yiming-time-reminder',
      data: { url: '/forecast/today' },
    })
  } else {
    new Notification('易明阶段提醒', { body: signal.title, icon: '/icon-192.png' })
  }
  localStorage.setItem(LAST_NOTIFICATION_KEY, bucket)
  return true
}
