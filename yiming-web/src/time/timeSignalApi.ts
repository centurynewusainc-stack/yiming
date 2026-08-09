import type { DestinyTimeSignal } from '../types/destinyTime'
import type { TimePreferences } from './timePreferences'

const base = () => {
  if (typeof window === 'undefined') return 'http://localhost:3001/api'
  const { hostname, origin } = window.location
  return hostname === 'localhost' || hostname === '127.0.0.1' ? `http://${hostname}:3001/api` : `${origin}/api`
}
const request = (path: string, init: RequestInit = {}) => fetch(`${base()}${path}`, {
  credentials: 'include',
  headers: { 'Content-Type': 'application/json', ...(init.headers || {}) },
  ...init,
})

export const fetchTimeSignals = async (): Promise<DestinyTimeSignal[]> => {
  const response = await request('/time-signals')
  if (!response.ok) throw new Error('云端阶段信号读取失败')
  return response.json() as Promise<DestinyTimeSignal[]>
}

export const reconcileTimeSignals = async (signals: DestinyTimeSignal[]): Promise<DestinyTimeSignal[]> => {
  const response = await request('/time-signals/reconcile', { method: 'PUT', body: JSON.stringify({ signals }) })
  if (!response.ok) throw new Error('云端阶段信号重算失败')
  return response.json() as Promise<DestinyTimeSignal[]>
}

export const dismissTimeSignal = async (id: string): Promise<void> => {
  const response = await request(`/time-signals/${encodeURIComponent(id)}/dismiss`, { method: 'POST' })
  if (!response.ok && response.status !== 404) throw new Error('阶段信号忽略失败')
}

export const fetchTimePreferences = async (): Promise<TimePreferences> => {
  const response = await request('/time-preferences')
  if (!response.ok) throw new Error('云端提醒偏好读取失败')
  return response.json() as Promise<TimePreferences>
}

export const updateTimePreferences = async (preferences: TimePreferences): Promise<TimePreferences> => {
  const response = await request('/time-preferences', { method: 'PUT', body: JSON.stringify(preferences) })
  if (!response.ok) throw new Error('云端提醒偏好保存失败')
  return response.json() as Promise<TimePreferences>
}

export const sendTimeSignalFeedback = async (
  action: 'opened' | 'snoozed' | 'completed' | 'helpful' | 'not_helpful',
  signalId?: string,
): Promise<void> => {
  const response = await request('/time-signal-feedback', { method: 'POST', body: JSON.stringify({ action, ...(signalId ? { signalId } : {}) }) })
  if (!response.ok) throw new Error('阶段反馈保存失败')
}
