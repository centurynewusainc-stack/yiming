const getApiBase = (): string => {
  if (typeof window === 'undefined' || !window.location) {
    return 'http://localhost:3001/api'
  }

  const { hostname, origin } = window.location
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return `http://${hostname}:3001/api`
  }

  return `${origin}/api`
}

export interface ConsultationListItemRecord {
  threadId: string
  ownerId: string
  method: string
  category: string
  preferredStyle?: string
  title: string
  summary: string
  /** 列表回填程序线索用；来自 detail.evidence.items 轻量投影 */
  basisSignals?: string[]
  isUnlocked: boolean
  updatedAt: number
}

export interface ConsultationDetailRecord extends ConsultationListItemRecord {
  detail: {
    verdict: Record<string, unknown>
    resultCard: Record<string, unknown> | null
    whyThisMatters: Record<string, unknown> | null
    evidence: Record<string, unknown>
    translation: Record<string, unknown>
    actionLinks: unknown[]
    timing: Record<string, unknown>
    warnings: string[]
    historicalCase?: Record<string, unknown>
  }
  createdAt: number
}

export const syncConsultationRecord = async (payload: unknown) => {
  const response = await fetch(`${getApiBase()}/consultations/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error('咨询记录同步失败')
  }

  return response.json()
}

export const getConsultationRecords = async (ownerId: string): Promise<ConsultationListItemRecord[]> => {
  const response = await fetch(`${getApiBase()}/consultations?ownerId=${encodeURIComponent(ownerId)}`)

  if (!response.ok) {
    throw new Error('咨询记录列表加载失败')
  }

  return response.json()
}

export const getConsultationRecordDetail = async (ownerId: string, threadId: string): Promise<ConsultationDetailRecord> => {
  const response = await fetch(`${getApiBase()}/consultations/${encodeURIComponent(threadId)}?ownerId=${encodeURIComponent(ownerId)}`)

  if (!response.ok) {
    throw new Error('咨询记录详情加载失败')
  }

  return response.json()
}

export { getApiBase }
