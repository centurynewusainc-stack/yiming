import type { ConsultationMethod } from '../consultation/types'

export type OrchestratorTaskType = 'consultation_report'
export type OrchestratorStep = 'calculate' | 'retrieve' | 'memory' | 'graph' | 'generate' | 'quality'
export type OrchestratorStepStatus = 'completed' | 'skipped' | 'degraded' | 'failed'

export interface OrchestratorEvidenceRef {
  kind: 'program' | 'knowledge_chunk' | 'knowledge_graph' | 'authorized_memory'
  ref: string
  version?: string
  usage: string
}

export interface OrchestratorPolicy {
  version: 'destiny-orchestrator-v1'
  timeoutMs: number
  maxAttempts: number
  maxInputChars: number
  maxOutputTokens: number
  maxEstimatedCostMicros: number
  allowModelFallback: boolean
  userFactsMutable: false
}

export interface OrchestratorStepTrace {
  step: OrchestratorStep
  status: OrchestratorStepStatus
  latencyMs: number
  evidenceRefs: OrchestratorEvidenceRef[]
  errorCode?: string
}

export interface ConsultationOrchestratorRequest {
  requestId: string
  taskType: OrchestratorTaskType
  method: ConsultationMethod
  query: string
  prompt: string
  programEvidence: string[]
  authorizedMemoryRefs: Array<{ id: string; title: string }>
}

export interface ConsultationOrchestratorResult {
  runId: string
  status: 'completed' | 'degraded'
  policyVersion: string
  rawOutput: string
  evidence: OrchestratorEvidenceRef[]
  trace: OrchestratorStepTrace[]
  usage: {
    modelId: string
    fallbackModelId?: string
    inputTokens?: number
    outputTokens?: number
    estimatedCostMicros?: number
    latencyMs: number
  }
  quality: { structureValid: boolean; violations: string[] }
}
