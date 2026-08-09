import rollout from '../../knowledge/evaluations/orchestrator-rollout.json'
import type { ConsultationOrchestratorRequest, ConsultationOrchestratorResult } from './orchestratorTypes'

const apiBase = () => {
  if (typeof window === 'undefined') return 'http://localhost:3001/api'
  const { hostname, origin } = window.location
  return hostname === 'localhost' || hostname === '127.0.0.1' ? `http://${hostname}:3001/api` : `${origin}/api`
}

export const isConsultationOrchestratorCandidateEnabled = (): boolean => rollout.candidateEnabled === true

export const runConsultationOrchestrator = async (
  request: ConsultationOrchestratorRequest,
): Promise<ConsultationOrchestratorResult | null> => {
  if (!isConsultationOrchestratorCandidateEnabled()) return null
  const response = await fetch(`${apiBase()}/orchestrator/consultation-report`, {
    method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request),
  })
  if (!response.ok) throw new Error(`编排任务失败：${response.status}`)
  return response.json() as Promise<ConsultationOrchestratorResult>
}
