import type { Master } from '../types'

export type GamePromptConfig = {
  baseRole: string
  analysisStyle: string
  invalidImagePrompt?: string
}

export interface ExtendedMaster extends Master {
  gamePrompts?: Record<string, GamePromptConfig>
}

export interface MasterConfig {
  masters: ExtendedMaster[]
  version: string
}

export interface AnalysisRequest {
  data: unknown
  master: Master
  type: string
  question?: string
}

export interface AnalysisResponse {
  analysis: string
  confidence?: number
  processingTime?: number
}

export interface ArkRequestConfig {
  apiKey: string
  model: string
  temperature?: number
  maxOutputTokens?: number
  candidateCount?: number
}

export enum MasterServiceError {
  INVALID_API_KEY = 'INVALID_API_KEY',
  NETWORK_ERROR = 'NETWORK_ERROR',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  INVALID_REQUEST = 'INVALID_REQUEST',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}
