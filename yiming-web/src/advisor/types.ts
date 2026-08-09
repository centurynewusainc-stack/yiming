import type { ConsultationCategory } from '../consultation/types'

export type AdvisorWorkspaceStatus = 'active' | 'completed' | 'archived'
export type AdvisorActionStatus = 'pending' | 'completed' | 'cancelled'

export interface AdvisorOption {
  id: string
  label: string
  benefits: string[]
  risks: string[]
  assumptions: string[]
}
export interface AdvisorRisk {
  id: string
  label: string
  severity: 'low' | 'medium' | 'high'
  mitigation: string
}
export interface AdvisorAction {
  id: string
  label: string
  status: AdvisorActionStatus
  dueAt?: number
}
export interface AdvisorExperiment { id:string; hypothesis:string; metric:string; baseline:string; target:string; observed:string; status:'planned'|'running'|'reviewed'|'cancelled'; startedAt?:number; reviewDueAt?:number; linkedMemoryEventIds:string[] }
export interface AdvisorReview {
  id: string
  workspaceId: string
  outcome: string
  decision: string
  nextAction: string
  createdAt: number
}
export interface AdvisorWorkspace {
  id: string
  title: string
  category: ConsultationCategory
  status: AdvisorWorkspaceStatus
  objective: string
  linkedGoalId?: string
  consultationIds: string[]
  timeSignalIds: string[]
  options: AdvisorOption[]
  risks: AdvisorRisk[]
  actions: AdvisorAction[]
  experiments: AdvisorExperiment[]
  reviewDueAt?: number
  reviews: AdvisorReview[]
  createdAt: number
  updatedAt: number
}
