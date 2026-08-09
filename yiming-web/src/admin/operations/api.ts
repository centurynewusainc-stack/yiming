const base = () => {
  if (typeof window === 'undefined') return 'http://localhost:3001/api'
  const { hostname, origin } = window.location
  return hostname === 'localhost' || hostname === '127.0.0.1' ? `http://${hostname}:3001/api` : `${origin}/api`
}
const request = async (path: string, init: RequestInit = {}) => {
  const response = await fetch(`${base()}${path}`, { credentials: 'include', headers: { 'Content-Type': 'application/json', ...(init.headers || {}) }, ...init })
  if (!response.ok) {
    let message = '运营治理服务请求失败'
    try { message = ((await response.json()) as { error?: string }).error || message } catch { /* fallback */ }
    throw new Error(message)
  }
  return response
}

export interface OperationsOverview {
  generatedAt: number
  runtime: { startedAt: number; uptimeSeconds: number; counters: Record<string, number>; memory: { rssBytes: number; heapUsedBytes: number } }
  incidents: Array<{ status: string; severity: string; count: number }>
  orchestrator24h: Array<{ status: string; count: number; cost_micros: string }>
  billing24h: Array<{ status: string; count: number }>
  community: Array<{ status: string; count: number }>
  artifacts: Array<{ artifact_type: string; status: string; count: number }>
}
export interface Incident { id: string; severity: string; status: string; error_code: string; route: string | null; occurrence_count: number; first_seen_at: number; last_seen_at: number; resolution_note: string | null }
export interface GovernanceArtifact { id: string; artifact_type: string; name: string; version: string; status: string; checksum: string | null; created_at: number }
export interface AuditEvent { id: number; owner_id: string; action: string; created_at: number; metadata: Record<string, unknown> }
export interface RetentionPolicy {
  data_class: string
  retention_days: number | null
  deletion_mode: 'delete' | 'anonymize' | 'retain_legal'
  legal_basis: string
  policy_version: string
  updated_by: string | null
  updated_at: number
}

export const fetchOperationsOverview = async () => (await request('/admin/operations/overview')).json() as Promise<OperationsOverview>
export const fetchIncidents = async () => (await request('/admin/operations/incidents')).json() as Promise<Incident[]>
export const updateIncident = async (id: string, status: string, resolutionNote?: string) => (await request(`/admin/operations/incidents/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status, resolutionNote }) })).json() as Promise<Incident>
export const fetchGovernanceArtifacts = async () => (await request('/admin/operations/artifacts')).json() as Promise<GovernanceArtifact[]>
export const createGovernanceArtifact = async (input: { artifactType: string; name: string; version: string; checksum?: string }) => (await request('/admin/operations/artifacts', { method: 'POST', body: JSON.stringify(input) })).json() as Promise<GovernanceArtifact>
export const updateArtifactStatus = async (id: string, status: string) => (await request(`/admin/operations/artifacts/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: JSON.stringify({ status }) })).json() as Promise<GovernanceArtifact>
export const fetchAuditEvents = async () => (await request('/admin/operations/audit')).json() as Promise<AuditEvent[]>
export const fetchRetentionPolicies = async () => (await request('/admin/operations/retention')).json() as Promise<RetentionPolicy[]>
export const saveRetentionPolicy = async (policy: RetentionPolicy) => (await request(`/admin/operations/retention/${encodeURIComponent(policy.data_class)}`, {
  method: 'PUT',
  body: JSON.stringify({
    retentionDays: policy.retention_days,
    deletionMode: policy.deletion_mode,
    legalBasis: policy.legal_basis,
    policyVersion: policy.policy_version,
  }),
})).json() as Promise<RetentionPolicy>
