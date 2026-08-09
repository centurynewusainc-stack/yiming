import type { KnowledgeCatalogResponse, KnowledgeOcrResponse, KnowledgePassageResponse, KnowledgeTextImport, KnowledgeTextImportExport, KnowledgeTopicDetail, RetrievalFilters, RetrievalPreview, RetrievalStatus } from './types'

const base = () => {
  if (typeof window === 'undefined') return 'http://localhost:3001/api'
  const { hostname, origin } = window.location
  return hostname === 'localhost' || hostname === '127.0.0.1' ? `http://${hostname}:3001/api` : `${origin}/api`
}
const get = async <T,>(path: string): Promise<T> => {
  const response = await fetch(`${base()}${path}`, { credentials: 'include' })
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { error?: string }
    throw new Error(body.error || '知识目录读取失败')
  }
  return response.json() as Promise<T>
}
const send = async <T,>(path:string, method:string, body?:unknown):Promise<T> => {
  const response = await fetch(`${base()}${path}`, { method, credentials:'include', headers:{'Content-Type':'application/json'}, ...(body === undefined ? {} : { body:JSON.stringify(body) }) })
  if (!response.ok) { const payload = await response.json().catch(()=>({})) as {error?:string}; throw new Error(payload.error || '知识导入操作失败') }
  return response.json() as Promise<T>
}
export const fetchKnowledgeCatalog = () => get<KnowledgeCatalogResponse>('/knowledge/catalog')
export const fetchKnowledgeTopicDetail = (topicId: string) => get<KnowledgeTopicDetail>(`/knowledge/catalog/topics/${encodeURIComponent(topicId)}`)
export const fetchRetrievalStatus = () => get<RetrievalStatus>('/knowledge/retrieval/status')
export const fetchKnowledgePassages = () => get<KnowledgePassageResponse>('/knowledge/catalog/passages')
export const fetchKnowledgeOcrBatches = () => get<KnowledgeOcrResponse>('/knowledge/catalog/ocr-batches')
export const fetchKnowledgeTextImports = () => get<{items:KnowledgeTextImport[]}>('/knowledge/text-imports')
export const createKnowledgeTextImport = (body:{title:string;bookId:string;editionLabel:string;domain:string;sourceUrl:string;sourceLabel:string;rightsBasis:string;sourceFormat:string;text:string;rightsConfirmed:boolean}) => send<KnowledgeTextImport>('/knowledge/text-imports','POST',body)
export const suggestKnowledgeTextCorrections = (id:string, segmentIds?:string[]) => send<KnowledgeTextImport>(`/knowledge/text-imports/${encodeURIComponent(id)}/correction-suggestions`,'POST',{segmentIds})
export const reviewKnowledgeTextCorrections = (id:string, acceptedSuggestionIds:string[]) => send<KnowledgeTextImport>(`/knowledge/text-imports/${encodeURIComponent(id)}/review`,'POST',{acceptedSuggestionIds})
export const exportKnowledgeTextImport = (id:string) => get<KnowledgeTextImportExport>(`/knowledge/text-imports/${encodeURIComponent(id)}/export`)
export const previewRetrieval = async (query: string, method: string, filters: RetrievalFilters = {}): Promise<RetrievalPreview> => {
  const response = await fetch(`${base()}/knowledge/retrieve`, {
    method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, method, filters, limit: 5, usageLocation: 'retrieval-candidate' }),
  })
  if (!response.ok) throw new Error('检索预览失败')
  return response.json() as Promise<RetrievalPreview>
}
