const base = () => {
  if (typeof window === 'undefined') return 'http://localhost:3001/api'
  const { hostname, origin } = window.location
  return hostname === 'localhost' || hostname === '127.0.0.1' ? `http://${hostname}:3001/api` : `${origin}/api`
}
const request = async (path: string, init: RequestInit = {}) => {
  const response = await fetch(`${base()}${path}`, { credentials: 'include', headers: { 'Content-Type': 'application/json', ...(init.headers || {}) }, ...init })
  if (!response.ok) { let message = '企业服务请求失败'; try { message = ((await response.json()) as { error?: string }).error || message } catch { /* fallback */ } throw new Error(message) }
  return response
}
export interface EnterpriseStatus { enabled: boolean; complianceApproved: boolean; aggregateInsightsEnabled: boolean; policyVersion: string }
export interface EnterpriseTenant { id: string; name: string; region: string; status: string; policy_version: string; role: 'owner' | 'admin' | 'member'; membership_status: string }
export interface EnterpriseWorkspace { id: string; title: string; objective: string; status: 'active' | 'completed' | 'archived'; reflection: Record<string, unknown>; visibility: 'private'; created_at: number; updated_at: number }
export interface EnterpriseMember { user_id: string; role: 'owner' | 'admin' | 'member'; status: 'active' | 'suspended' | 'revoked'; joined_at: number | null; created_at: number }
export interface EnterpriseConsent { purpose: 'employee_growth_advisor' | 'anonymous_team_aggregate'; status: 'granted' | 'withdrawn'; policyVersion: string; createdAt: number }
export interface EnterpriseAggregate { sampleSize: number; minimumSampleSize: number; workspaceStatusCounts: Array<{ status: string; count: number }>; containsIndividualData: false }
export const fetchEnterpriseStatus = async () => (await request('/enterprise/status')).json() as Promise<EnterpriseStatus>
export const fetchEnterpriseTenants = async () => (await request('/enterprise/tenants')).json() as Promise<EnterpriseTenant[]>
export const createEnterpriseTenant = async (name: string, region: string) => (await request('/enterprise/tenants', { method: 'POST', body: JSON.stringify({ name, region }) })).json() as Promise<EnterpriseTenant>
export const fetchEnterpriseMembers = async (tenantId: string) => (await request(`/enterprise/tenants/${encodeURIComponent(tenantId)}/members`)).json() as Promise<EnterpriseMember[]>
export const addEnterpriseMember = async (tenantId: string, email: string, role: 'admin' | 'member') => (await request(`/enterprise/tenants/${encodeURIComponent(tenantId)}/members`, { method: 'POST', body: JSON.stringify({ email, role }) })).json() as Promise<EnterpriseMember>
export const updateEnterpriseMember = async (tenantId: string, userId: string, role: 'admin' | 'member', status: EnterpriseMember['status']) => (await request(`/enterprise/tenants/${encodeURIComponent(tenantId)}/members/${encodeURIComponent(userId)}`, { method: 'PATCH', body: JSON.stringify({ role, status }) })).json() as Promise<EnterpriseMember>
export const grantEnterpriseConsent = async (tenantId: string, purpose: EnterpriseConsent['purpose'], status: EnterpriseConsent['status']) => (await request(`/enterprise/tenants/${encodeURIComponent(tenantId)}/consents`, { method: 'POST', body: JSON.stringify({ purpose, status }) })).json() as Promise<EnterpriseConsent>
export const fetchEnterpriseConsents = async (tenantId: string) => (await request(`/enterprise/tenants/${encodeURIComponent(tenantId)}/consents`)).json() as Promise<EnterpriseConsent[]>
export const fetchEnterpriseAggregate = async (tenantId: string) => (await request(`/enterprise/tenants/${encodeURIComponent(tenantId)}/team-aggregate`)).json() as Promise<EnterpriseAggregate>
export const fetchEnterpriseWorkspaces = async (tenantId: string) => (await request(`/enterprise/tenants/${encodeURIComponent(tenantId)}/workspaces`)).json() as Promise<EnterpriseWorkspace[]>
export const createEnterpriseWorkspace = async (tenantId: string, title: string, objective: string) => (await request(`/enterprise/tenants/${encodeURIComponent(tenantId)}/workspaces`, { method: 'POST', body: JSON.stringify({ title, objective }) })).json() as Promise<EnterpriseWorkspace>
export const saveEnterpriseWorkspace = async (tenantId: string, workspace: EnterpriseWorkspace) => (await request(`/enterprise/tenants/${encodeURIComponent(tenantId)}/workspaces/${encodeURIComponent(workspace.id)}`, { method: 'PUT', body: JSON.stringify(workspace) })).json() as Promise<EnterpriseWorkspace>
export const deleteEnterpriseWorkspace = async (tenantId: string, workspaceId: string) => { await request(`/enterprise/tenants/${encodeURIComponent(tenantId)}/workspaces/${encodeURIComponent(workspaceId)}`, { method: 'DELETE' }) }
