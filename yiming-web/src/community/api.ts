import type { CommunityBlock, CommunityStatus, CommunityTopic, CommunityTopicInput } from './types'

const base = () => {
  if (typeof window === 'undefined') return 'http://localhost:3001/api'
  const { hostname, origin } = window.location
  return hostname === 'localhost' || hostname === '127.0.0.1' ? `http://${hostname}:3001/api` : `${origin}/api`
}

const request = async (path: string, init: RequestInit = {}) => {
  const response = await fetch(`${base()}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init.headers || {}) },
    ...init,
  })
  if (!response.ok) {
    let message = '社区服务请求失败'
    try { message = ((await response.json()) as { error?: string }).error || message } catch { /* stable fallback */ }
    throw new Error(message)
  }
  return response
}

export const fetchCommunityStatus = async () => (await request('/community/status')).json() as Promise<CommunityStatus>
export const fetchCommunityTopics = async (scope: 'mine' | 'public') => (await request(`/community/topics?scope=${scope}`)).json() as Promise<CommunityTopic[]>
export const createCommunityTopic = async (input: CommunityTopicInput) => (await request('/community/topics', { method: 'POST', body: JSON.stringify(input) })).json() as Promise<CommunityTopic>
export const updateCommunityTopic = async (topicId: string, input: CommunityTopicInput) => (await request(`/community/topics/${encodeURIComponent(topicId)}`, { method: 'PATCH', body: JSON.stringify(input) })).json() as Promise<CommunityTopic>
export const submitCommunityTopic = async (topicId: string) => (await request(`/community/topics/${encodeURIComponent(topicId)}/submit`, { method: 'POST' })).json() as Promise<CommunityTopic>
export const deleteCommunityTopic = async (topicId: string) => { await request(`/community/topics/${encodeURIComponent(topicId)}`, { method: 'DELETE' }) }
export const reportCommunityTopic = async (topicId: string, reason: string) => { await request(`/community/topics/${encodeURIComponent(topicId)}/reports`, { method: 'POST', body: JSON.stringify({ reason }) }) }
export const blockCommunityAuthor = async (authorAlias: string) => { await request('/community/blocks', { method: 'POST', body: JSON.stringify({ authorAlias }) }) }
export const fetchCommunityBlocks = async () => (await request('/community/blocks')).json() as Promise<CommunityBlock[]>
export const unblockCommunityAuthor = async (authorAlias: string) => { await request(`/community/blocks/${encodeURIComponent(authorAlias)}`, { method: 'DELETE' }) }
export const fetchModerationQueue = async () => (await request('/community/moderation/queue')).json() as Promise<CommunityTopic[]>
export const decideCommunityTopic = async (topicId: string, decision: 'publish' | 'reject' | 'remove' | 'restore', reason?: string) => (await request(`/community/moderation/${encodeURIComponent(topicId)}/decision`, { method: 'POST', body: JSON.stringify({ decision, reason }) })).json() as Promise<CommunityTopic>
