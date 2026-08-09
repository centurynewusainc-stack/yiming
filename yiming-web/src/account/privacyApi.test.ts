import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listPrivacyConsents, updatePrivacyConsent } from './privacyApi'

const fetchMock = vi.fn()
const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
})

describe('privacyApi', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  it('normalizes database field names from the consent ledger', async () => {
    fetchMock.mockResolvedValue(jsonResponse([{
      purpose: 'personalization',
      policy_version: 'privacy-v1',
      status: 'granted',
      source: 'web',
      created_at: 123,
    }]))

    await expect(listPrivacyConsents()).resolves.toEqual([{
      purpose: 'personalization',
      policyVersion: 'privacy-v1',
      status: 'granted',
      source: 'web',
      createdAt: 123,
    }])
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/privacy/consents', { credentials: 'include' })
  })

  it('records a consent change with the active policy version', async () => {
    fetchMock.mockResolvedValue(jsonResponse({
      purpose: 'analytics', policyVersion: 'privacy-v1', status: 'withdrawn', createdAt: 456,
    }, 201))

    const result = await updatePrivacyConsent('analytics', 'withdrawn')

    expect(result.status).toBe('withdrawn')
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/privacy/consents', expect.objectContaining({
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify({ purpose: 'analytics', status: 'withdrawn', policyVersion: 'privacy-v1' }),
    }))
  })
})
