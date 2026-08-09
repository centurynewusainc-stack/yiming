import rollout from '../../../knowledge/evaluations/retrieval-rollout.json'
import type { ConsultationMethod } from '../../consultation/types'

export type KnowledgeRetrievalResult = {
  chunkId: string
  topicId: string
  version: string
  title: string
  section: string
  excerpt: string
  score: number
  reasons: string[]
  contentLayer: string
  licenseStatus: string
  reviewStatus: string
  sourceRefs: string[]
}
export type KnowledgeRetrievalTrace = {
  runId: string
  mode: string
  policyVersion: string
  usageLocation: 'report-prompt-context'
  results: KnowledgeRetrievalResult[]
}

export const isKnowledgeRetrievalCandidateEnabled = (): boolean => rollout.candidateEnabled === true
const base = () => {
  if (typeof window === 'undefined') return 'http://localhost:3001/api'
  const { hostname, origin } = window.location
  return hostname === 'localhost' || hostname === '127.0.0.1' ? `http://${hostname}:3001/api` : `${origin}/api`
}
export const retrieveKnowledgeCandidates = async (input: {
  query: string
  method: ConsultationMethod
  programSignals: string[]
}): Promise<KnowledgeRetrievalTrace | null> => {
  if (!isKnowledgeRetrievalCandidateEnabled()) return null
  const response = await fetch(`${base()}/knowledge/retrieve`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...input, limit: 5, usageLocation: 'report-prompt-context' }),
  })
  if (!response.ok) throw new Error('知识检索候选读取失败')
  return response.json() as Promise<KnowledgeRetrievalTrace>
}

export const buildRetrievalPromptContext = (trace: KnowledgeRetrievalTrace | null | undefined): string => {
  if (!trace?.results.length) return ''
  const rows = trace.results.slice(0, 4).map((item) => [
    `- chunk: ${item.chunkId}@${item.version}`,
    `  层级: ${item.contentLayer}；审核: ${item.reviewStatus}；分数: ${item.score}`,
    `  召回理由: ${item.reasons.join('；')}`,
    `  内容: ${item.excerpt.slice(0, 700)}`,
  ].join('\n'))
  return `\n\n候选知识检索上下文（${trace.mode}）：\n${rows.join('\n')}\n使用约束：候选内容只提供解释证据，不能覆盖程序盘面事实；仅可使用 reviewed/published 且许可允许的现代解释。不得把 reference_only 书目写成原文引证，不得在用户可见文本泄漏 chunk ID。`
}
