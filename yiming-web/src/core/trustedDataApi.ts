import { getAccountSession } from './account'
import type { ConsultationBirthInfo } from '../consultation/types'
import type { MemoryEvent } from './memoryTimeline'
import type { LifeObject } from '../memory/lifeModel'

const base = () => {
  if (typeof window === 'undefined') return 'http://localhost:3001/api'
  const { hostname, origin } = window.location
  return hostname === 'localhost' || hostname === '127.0.0.1' ? `http://${hostname}:3001/api` : `${origin}/api`
}
const request = (path: string, init: RequestInit = {}) => fetch(`${base()}${path}`, { credentials: 'include', headers: { 'Content-Type': 'application/json', ...(init.headers || {}) }, ...init })
export const isCloudProfileAvailable = () => Boolean(getAccountSession())
export const saveCloudBirthProfile = async (profile: ConsultationBirthInfo) => {
  const response = await request('/birth-profile', { method: 'PUT', body: JSON.stringify(profile) })
  if (!response.ok) throw new Error('云端档案保存失败')
}
export const fetchCloudBirthProfile = async (): Promise<ConsultationBirthInfo | null> => {
  const response = await request('/birth-profile')
  if (!response.ok) return null
  const row = await response.json() as { payload?: ConsultationBirthInfo } | null
  return row?.payload ?? null
}
export const saveCloudMemoryEvent = async (event: MemoryEvent) => {
  const response = await request('/memory-events', { method: 'POST', body: JSON.stringify(event) })
  if (!response.ok) throw new Error('云端记忆保存失败')
}
export const fetchCloudMemoryEvents = async (): Promise<MemoryEvent[]> => {
  const response = await request('/memory-events')
  if (!response.ok) return []
  const rows = await response.json() as Array<{ payload?: MemoryEvent }>
  return rows.flatMap((row) => row.payload ? [row.payload] : [])
}
export const deleteCloudMemoryEvent = async (id: string): Promise<void> => {
  const response = await request(`/memory-events/${encodeURIComponent(id)}`, { method: 'DELETE' })
  if (!response.ok && response.status !== 404) throw new Error('云端记忆删除失败')
}
export const fetchCloudLifeObjects = async (): Promise<LifeObject[]> => {
  const response = await request('/life-objects')
  if (!response.ok) return []
  return response.json() as Promise<LifeObject[]>
}
export const saveCloudLifeObject = async (item: LifeObject): Promise<LifeObject> => {
  const response = await request(`/life-objects/${encodeURIComponent(item.id)}`, { method: 'PUT', body: JSON.stringify(item) })
  if (!response.ok) throw new Error('云端人生对象保存失败')
  return response.json() as Promise<LifeObject>
}
export const deleteCloudLifeObject = async (id: string): Promise<void> => {
  const response = await request(`/life-objects/${encodeURIComponent(id)}`, { method: 'DELETE' })
  if (!response.ok && response.status !== 404) throw new Error('云端人生对象删除失败')
}
