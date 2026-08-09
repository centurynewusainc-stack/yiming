import { sanitizeDisplayProse } from '../consultation/programSignals'
import type { ConsultationCategory } from '../consultation/types'
import type { AdvisorAction, AdvisorExperiment, AdvisorOption, AdvisorReview, AdvisorRisk, AdvisorWorkspace, AdvisorWorkspaceStatus } from './types'

export const ADVISOR_WORKSPACES_STORAGE_KEY = 'yiming-advisor-workspaces-v1'
const CATEGORIES = new Set<ConsultationCategory>(['relationship', 'career', 'wealth', 'family', 'fortune', 'dream'])
const STATUSES = new Set<AdvisorWorkspaceStatus>(['active', 'completed', 'archived'])
const text = (value: unknown, max = 2000) => typeof value === 'string' ? (sanitizeDisplayProse(value) || '').slice(0, max) : ''
const ids = (value: unknown, max = 40) => Array.isArray(value) ? Array.from(new Set(value.filter((item): item is string => typeof item === 'string' && /^[A-Za-z0-9_-]{3,160}$/.test(item)))).slice(0, max) : []
const time = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined
const createId = (prefix: string) => `${prefix}${Date.now()}_${Math.random().toString(36).slice(2, 10)}`

const normalizeOptions = (value: unknown): AdvisorOption[] => Array.isArray(value) ? value.flatMap((row) => {
  if (!row || typeof row !== 'object') return []
  const item = row as Partial<AdvisorOption>; const label = text(item.label, 240); if (!label) return []
  const strings = (source: unknown) => Array.isArray(source) ? source.map((entry) => text(entry, 400)).filter(Boolean).slice(0, 8) : []
  return [{ id: text(item.id, 160) || createId('option_'), label, benefits: strings(item.benefits), risks: strings(item.risks), assumptions: strings(item.assumptions) }]
}).slice(0, 8) : []
const normalizeRisks = (value: unknown): AdvisorRisk[] => Array.isArray(value) ? value.flatMap((row) => {
  if (!row || typeof row !== 'object') return []
  const item = row as Partial<AdvisorRisk>; const label = text(item.label, 300); if (!label) return []
  return [{ id: text(item.id, 160) || createId('risk_'), label, severity: ['low', 'medium', 'high'].includes(item.severity || '') ? item.severity as AdvisorRisk['severity'] : 'medium', mitigation: text(item.mitigation, 500) }]
}).slice(0, 20) : []
const normalizeActions = (value: unknown): AdvisorAction[] => Array.isArray(value) ? value.flatMap((row) => {
  if (!row || typeof row !== 'object') return []
  const item = row as Partial<AdvisorAction>; const label = text(item.label, 300); if (!label) return []
  return [{ id: text(item.id, 160) || createId('action_'), label, status: ['pending', 'completed', 'cancelled'].includes(item.status || '') ? item.status as AdvisorAction['status'] : 'pending', ...(time(item.dueAt) ? { dueAt: time(item.dueAt) } : {}) }]
}).slice(0, 30) : []
const normalizeExperiments=(value:unknown):AdvisorExperiment[]=>Array.isArray(value)?value.flatMap((row)=>{if(!row||typeof row!=='object')return[];const item=row as Partial<AdvisorExperiment>;const hypothesis=text(item.hypothesis,500);const metric=text(item.metric,240);if(!hypothesis||!metric)return[];return[{id:text(item.id,160)||createId('experiment_'),hypothesis,metric,baseline:text(item.baseline,240),target:text(item.target,240),observed:text(item.observed,500),status:['planned','running','reviewed','cancelled'].includes(item.status||'')?item.status as AdvisorExperiment['status']:'planned',...(time(item.startedAt)?{startedAt:time(item.startedAt)}:{}),...(time(item.reviewDueAt)?{reviewDueAt:time(item.reviewDueAt)}:{}),linkedMemoryEventIds:ids(item.linkedMemoryEventIds,20)}]}).slice(0,12):[]
const normalizeReviews = (value: unknown, workspaceId: string): AdvisorReview[] => Array.isArray(value) ? value.flatMap((row) => {
  if (!row || typeof row !== 'object') return []
  const item = row as Partial<AdvisorReview>; const outcome = text(item.outcome); const createdAt = time(item.createdAt); if (!outcome || !createdAt) return []
  return [{ id: text(item.id, 160) || createId('review_'), workspaceId, outcome, decision: text(item.decision), nextAction: text(item.nextAction), createdAt }]
}).sort((a, b) => b.createdAt - a.createdAt).slice(0, 50) : []

export const normalizeAdvisorWorkspace = (value: unknown): AdvisorWorkspace | null => {
  if (!value || typeof value !== 'object') return null
  const row = value as Partial<AdvisorWorkspace>; const id = text(row.id, 160); const title = text(row.title, 160); const createdAt = time(row.createdAt); const updatedAt = time(row.updatedAt)
  if (!id || !title || !createdAt || !updatedAt || !CATEGORIES.has(row.category as ConsultationCategory)) return null
  return { id, title, category: row.category as ConsultationCategory, status: STATUSES.has(row.status as AdvisorWorkspaceStatus) ? row.status as AdvisorWorkspaceStatus : 'active', objective: text(row.objective), ...(text(row.linkedGoalId, 160) ? { linkedGoalId: text(row.linkedGoalId, 160) } : {}), consultationIds: ids(row.consultationIds), timeSignalIds: ids(row.timeSignalIds), options: normalizeOptions(row.options), risks: normalizeRisks(row.risks), actions: normalizeActions(row.actions), experiments:normalizeExperiments(row.experiments), ...(time(row.reviewDueAt) ? { reviewDueAt: time(row.reviewDueAt) } : {}), reviews: normalizeReviews(row.reviews, id), createdAt, updatedAt }
}

export const listAdvisorWorkspaces = (): AdvisorWorkspace[] => {
  try { const parsed = JSON.parse(localStorage.getItem(ADVISOR_WORKSPACES_STORAGE_KEY) || '[]') as unknown; return Array.isArray(parsed) ? parsed.flatMap((item) => { const value = normalizeAdvisorWorkspace(item); return value ? [value] : [] }).sort((a, b) => b.updatedAt - a.updatedAt) : [] } catch { return [] }
}
const persist = (items: AdvisorWorkspace[]) => { const next = items.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 100); localStorage.setItem(ADVISOR_WORKSPACES_STORAGE_KEY, JSON.stringify(next)); return next }
export const upsertAdvisorWorkspace = (input: Partial<AdvisorWorkspace> & Pick<AdvisorWorkspace, 'title' | 'category'>): AdvisorWorkspace => {
  const current = input.id ? listAdvisorWorkspaces().find((item) => item.id === input.id) : undefined; const now = Date.now()
  const item = normalizeAdvisorWorkspace({ ...current, ...input, id: input.id || createId('advisor_'), status: input.status || current?.status || 'active', objective: input.objective ?? current?.objective ?? '', consultationIds: input.consultationIds ?? current?.consultationIds ?? [], timeSignalIds: input.timeSignalIds ?? current?.timeSignalIds ?? [], options: input.options ?? current?.options ?? [], risks: input.risks ?? current?.risks ?? [], actions: input.actions ?? current?.actions ?? [], experiments:input.experiments??current?.experiments??[], reviews: input.reviews ?? current?.reviews ?? [], createdAt: current?.createdAt || now, updatedAt: now })
  if (!item) throw new Error('顾问议题内容不完整'); persist([item, ...listAdvisorWorkspaces().filter((existing) => existing.id !== item.id)]); return item
}
export const mergeAdvisorWorkspaces = (items: AdvisorWorkspace[]) => { const map = new Map(listAdvisorWorkspaces().map((item) => [item.id, item])); for (const input of items) { const item = normalizeAdvisorWorkspace(input); const current = item ? map.get(item.id) : undefined; if (item && (!current || item.updatedAt >= current.updatedAt)) map.set(item.id, item) } return persist([...map.values()]) }
export const deleteAdvisorWorkspace = (id: string) => persist(listAdvisorWorkspaces().filter((item) => item.id !== id))
export const addAdvisorReview = (workspace: AdvisorWorkspace, input: Pick<AdvisorReview, 'outcome' | 'decision' | 'nextAction'>) => upsertAdvisorWorkspace({ ...workspace, reviews: [{ id: createId('review_'), workspaceId: workspace.id, outcome: input.outcome, decision: input.decision, nextAction: input.nextAction, createdAt: Date.now() }, ...workspace.reviews] })
