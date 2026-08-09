import type { AdvisorReview, AdvisorWorkspace } from './types'

const base = () => {
  if (typeof window === 'undefined') return 'http://localhost:3001/api'
  const { hostname, origin } = window.location
  return hostname === 'localhost' || hostname === '127.0.0.1' ? `http://${hostname}:3001/api` : `${origin}/api`
}
const request = (path: string, init: RequestInit = {}) => fetch(`${base()}${path}`, { credentials: 'include', headers: { 'Content-Type': 'application/json', ...(init.headers || {}) }, ...init })
export const fetchAdvisorWorkspaces = async (): Promise<AdvisorWorkspace[]> => { const response = await request('/advisor/workspaces'); if (!response.ok) throw new Error('云端顾问议题读取失败'); return response.json() as Promise<AdvisorWorkspace[]> }
export const saveAdvisorWorkspace = async (item: AdvisorWorkspace): Promise<AdvisorWorkspace> => { const response = await request(`/advisor/workspaces/${encodeURIComponent(item.id)}`, { method: 'PUT', body: JSON.stringify(item) }); if (!response.ok) throw new Error('云端顾问议题保存失败'); return response.json() as Promise<AdvisorWorkspace> }
export const saveAdvisorReview = async (workspaceId: string, review: Pick<AdvisorReview, 'outcome' | 'decision' | 'nextAction'>): Promise<AdvisorReview> => { const response = await request(`/advisor/workspaces/${encodeURIComponent(workspaceId)}/reviews`, { method: 'POST', body: JSON.stringify(review) }); if (!response.ok) throw new Error('云端复盘保存失败'); return response.json() as Promise<AdvisorReview> }
export const removeAdvisorWorkspace = async (id: string) => { const response = await request(`/advisor/workspaces/${encodeURIComponent(id)}`, { method: 'DELETE' }); if (!response.ok && response.status !== 404) throw new Error('云端顾问议题删除失败') }
