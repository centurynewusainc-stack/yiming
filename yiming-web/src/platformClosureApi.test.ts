import { beforeEach, describe, expect, it, vi } from 'vitest'

import { fetchRetentionPolicies, saveRetentionPolicy } from './admin/operations/api'
import { fetchCommunityBlocks, unblockCommunityAuthor } from './community/api'
import { fetchEnterpriseAggregate, fetchEnterpriseConsents, fetchEnterpriseMembers, updateEnterpriseMember } from './enterprise/api'

const fetchMock = vi.fn()
const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
})

describe('release closure API clients', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  it('lists and removes community author blocks', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([{ authorAlias: '星友-甲', blockedAt: 123 }]))
    await expect(fetchCommunityBlocks()).resolves.toEqual([{ authorAlias: '星友-甲', blockedAt: 123 }])
    expect(fetchMock).toHaveBeenLastCalledWith('http://localhost:3001/api/community/blocks', expect.objectContaining({ credentials: 'include' }))

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    await unblockCommunityAuthor('星友-甲')
    expect(fetchMock).toHaveBeenLastCalledWith('http://localhost:3001/api/community/blocks/%E6%98%9F%E5%8F%8B-%E7%94%B2', expect.objectContaining({ method: 'DELETE', credentials: 'include' }))
  })

  it('reads and updates data retention policy metadata', async () => {
    const policy = { data_class: 'consultation_content', retention_days: 365, deletion_mode: 'delete' as const, legal_basis: 'user_service', policy_version: 'retention-v1', updated_by: null, updated_at: 0 }
    fetchMock.mockResolvedValueOnce(jsonResponse([policy]))
    await expect(fetchRetentionPolicies()).resolves.toEqual([policy])

    fetchMock.mockResolvedValueOnce(jsonResponse(policy))
    await saveRetentionPolicy(policy)
    expect(fetchMock).toHaveBeenLastCalledWith('http://localhost:3001/api/admin/operations/retention/consultation_content', expect.objectContaining({
      method: 'PUT',
      credentials: 'include',
      body: JSON.stringify({ retentionDays: 365, deletionMode: 'delete', legalBasis: 'user_service', policyVersion: 'retention-v1' }),
    }))
  })

  it('uses tenant-scoped member, consent and aggregate endpoints', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([{ user_id: 'user_1', role: 'member', status: 'active', joined_at: 1, created_at: 1 }]))
    await expect(fetchEnterpriseMembers('tenant 1')).resolves.toHaveLength(1)
    expect(fetchMock).toHaveBeenLastCalledWith('http://localhost:3001/api/enterprise/tenants/tenant%201/members', expect.objectContaining({ credentials: 'include' }))

    fetchMock.mockResolvedValueOnce(jsonResponse({ user_id: 'user_1', role: 'member', status: 'suspended' }))
    await updateEnterpriseMember('tenant 1', 'user 1', 'member', 'suspended')
    expect(fetchMock).toHaveBeenLastCalledWith('http://localhost:3001/api/enterprise/tenants/tenant%201/members/user%201', expect.objectContaining({ method: 'PATCH' }))

    fetchMock.mockResolvedValueOnce(jsonResponse([{ purpose: 'employee_growth_advisor', status: 'granted', policyVersion: 'enterprise-ethics-v1', createdAt: 2 }]))
    await expect(fetchEnterpriseConsents('tenant 1')).resolves.toEqual([expect.objectContaining({ status: 'granted' })])

    fetchMock.mockResolvedValueOnce(jsonResponse({ sampleSize: 5, minimumSampleSize: 5, workspaceStatusCounts: [], containsIndividualData: false }))
    await expect(fetchEnterpriseAggregate('tenant 1')).resolves.toMatchObject({ sampleSize: 5, containsIndividualData: false })
  })
})
