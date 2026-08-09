import type { PreciseBirthMoment } from '../time/preciseBirthMoment';

export type ConsultationCategory = 'relationship' | 'career' | 'wealth' | 'family' | 'fortune' | 'dream';
export type ConsultationMethod = 'liuyao' | 'qimen' | 'bazi' | 'zhougong' | 'palmistry';
export type PreferredStyle = 'professional' | 'gentle' | 'deep';

export interface ConsultationBirthInfo {
  gender?: 'male' | 'female' | 'other';
  birthDate?: string;
  birthTime?: string;
  birthPlace?: string;
  preciseBirth?: PreciseBirthMoment;
}

export interface ConsultationIntake {
  category: ConsultationCategory;
  question: string;
  background: string;
  focusAreas: string[];
  urgency?: 'low' | 'medium' | 'high';
  birthInfo?: ConsultationBirthInfo;
  preferredStyle?: PreferredStyle;
}

export interface MethodRecommendation {
  method: ConsultationMethod;
  label: string;
  reason: string;
  alternatives: Array<{
    method: ConsultationMethod;
    label: string;
    reason: string;
  }>;
}

export interface ConsultationReport {
  /** 知识引用保留在记录中；对用户只展示标题和匹配理由。 */
  knowledgeReferences?: Array<{
    topicId: string;
    version: string;
    title: string;
    matchReason: string;
  }>;
  summary: {
    title: string;
    conclusion: string;
    confidence: '偏强' | '中等' | '需观察';
  };
  divinationBasis: {
    method: ConsultationMethod;
    methodLabel: string;
    coreSignals: string[];
    explanation: string;
  };
  situation: {
    currentState: string;
    hiddenFactors: string[];
    opportunity: string;
    obstacle: string;
  };
  riskWarnings: string[];
  actionPlan: {
    immediate: string[];
    shortTerm: string[];
    avoid: string[];
  };
  timeline: {
    sevenDays: string;
    thirtyDays: string;
    ninetyDays: string;
  };
  followUpSuggestions: string[];
}

export interface ConsultationMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
}

export interface ConsultationThread {
  id: string;
  intake: ConsultationIntake;
  recommendation: MethodRecommendation;
  divinationData: unknown;
  freeReport: ConsultationReport;
  fullReport: ConsultationReport;
  isUnlocked: boolean;
  followUpsRemaining: number;
  messages: ConsultationMessage[];
  createdAt: number;
  updatedAt: number;
  usedMemoryEvents?: Array<{ id: string; title: string; createdAt: number; reason?: string }>;
  knowledgeRetrieval?: {
    runId: string;
    mode: string;
    policyVersion: string;
    usageLocation: 'report-prompt-context';
    results: Array<{
      chunkId: string;
      topicId: string;
      version: string;
      title: string;
      section: string;
      score: number;
      reasons: string[];
      contentLayer: string;
      licenseStatus: string;
      reviewStatus: string;
      sourceRefs: string[];
    }>;
  };
  orchestration?: {
    runId: string;
    status: 'completed' | 'degraded';
    policyVersion: string;
    evidence: Array<{ kind: 'program' | 'knowledge_chunk' | 'knowledge_graph' | 'authorized_memory'; ref: string; version?: string; usage: string }>;
    trace: Array<{ step: 'calculate' | 'retrieve' | 'memory' | 'graph' | 'generate' | 'quality'; status: 'completed' | 'skipped' | 'degraded' | 'failed'; latencyMs: number; errorCode?: string }>;
    usage: { modelId: string; fallbackModelId?: string; inputTokens?: number; outputTokens?: number; estimatedCostMicros?: number; latencyMs: number };
    quality: { structureValid: boolean; violations: string[] };
  };
}
