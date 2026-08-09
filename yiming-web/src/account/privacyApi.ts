import { AuthApiError } from './authApi'

const getApiBase = (): string => {
  if (typeof window === 'undefined' || !window.location) return 'http://localhost:3001/api'
  const { hostname, origin } = window.location
  return hostname === 'localhost' || hostname === '127.0.0.1'
    ? `http://${hostname}:3001/api`
    : `${origin}/api`
}

export type PrivacyPurpose = 'essential_service' | 'personalization' | 'notifications' | 'community' | 'analytics'
export type PrivacyConsentStatus = 'granted' | 'withdrawn'

export interface PrivacyConsent {
  purpose: PrivacyPurpose
  policyVersion: string
  status: PrivacyConsentStatus
  source: string
  createdAt: number
}

const readError = async (response: Response, fallback: string) => {
  try {
    const payload = await response.json() as { error?: string }
    return payload.error || fallback
  } catch {
    return fallback
  }
}

export const listPrivacyConsents = async (): Promise<PrivacyConsent[]> => {
  const response = await fetch(`${getApiBase()}/privacy/consents`, { credentials: 'include' })
  if (!response.ok) throw new AuthApiError(await readError(response, '隐私授权记录读取失败'), response.status)
  const rows = await response.json() as Array<{
    purpose: PrivacyPurpose
    policy_version?: string
    policyVersion?: string
    status: PrivacyConsentStatus
    source?: string
    created_at?: number
    createdAt?: number
  }>
  return rows.map((row) => ({
    purpose: row.purpose,
    policyVersion: row.policyVersion ?? row.policy_version ?? 'privacy-v1',
    status: row.status,
    source: row.source ?? 'web',
    createdAt: row.createdAt ?? row.created_at ?? 0,
  }))
}

export const updatePrivacyConsent = async (
  purpose: PrivacyPurpose,
  status: PrivacyConsentStatus,
  policyVersion = 'privacy-v1',
): Promise<PrivacyConsent> => {
  const response = await fetch(`${getApiBase()}/privacy/consents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ purpose, status, policyVersion }),
  })
  if (!response.ok) throw new AuthApiError(await readError(response, '隐私授权更新失败'), response.status)
  const row = await response.json() as {
    purpose: PrivacyPurpose
    policyVersion: string
    status: PrivacyConsentStatus
    createdAt: number
  }
  return { ...row, source: 'web' }
}
