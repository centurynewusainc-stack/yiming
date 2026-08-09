import express from 'express'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const enabled = Boolean(process.env.POSTGRES_TEST_URL)

describe.skipIf(!enabled)('E2-E4 PostgreSQL governance boundaries', () => {
  let app
  let pool
  const users = {
    owner: { id: 'z1_owner', email: 'owner@z1.test' },
    member: { id: 'z1_member', email: 'member@z1.test' },
    moderator: { id: 'z1_moderator', email: 'moderator@z1.test' },
  }

  beforeAll(async () => {
    process.env.DATABASE_URL = process.env.POSTGRES_TEST_URL
    process.env.COMMUNITY_PUBLIC_ENABLED = '0'
    process.env.COMMUNITY_MODERATOR_EMAILS = users.moderator.email
    process.env.OPERATIONS_ADMIN_EMAILS = users.moderator.email
    process.env.ENTERPRISE_ENABLED = '0'
    process.env.ENTERPRISE_COMPLIANCE_APPROVED = '0'
    process.env.ENTERPRISE_AGGREGATE_INSIGHTS_ENABLED = '0'
    const db = require('../db')
    pool = db.getPool()
    for (const user of Object.values(users)) {
      await pool.query(`INSERT INTO users (id,email,password_hash,password_salt,created_at,last_login_at) VALUES ($1,$2,'hash','salt',$3,$3) ON CONFLICT (id) DO NOTHING`, [user.id, user.email, Date.now()])
    }
    const requireUser = async (req, res) => {
      const user = Object.values(users).find((item) => item.id === req.get('X-Test-User'))
      if (!user) { res.status(401).json({ error: 'test login required' }); return null }
      return user
    }
    const audit = async () => undefined
    const { createCommunityRouter } = require('./community')
    const { createGovernanceRouter } = require('./governance')
    const { createEnterpriseRouter } = require('./enterprise')
    app = express()
    app.use(express.json())
    app.use('/api', createCommunityRouter({ requireUser, audit }))
    app.use('/api', createGovernanceRouter({ requireUser, audit }))
    app.use('/api', createEnterpriseRouter({ requireUser }))
  })

  afterAll(async () => {
    if (pool) {
      await pool.query(`DELETE FROM enterprise_tenants WHERE id LIKE 'tenant_%'`)
      await pool.query(`DELETE FROM community_topics WHERE owner_id LIKE 'z1_%'`)
      await pool.query(`DELETE FROM privacy_consents WHERE owner_id LIKE 'z1_%'`)
      await pool.query(`DELETE FROM governance_artifacts WHERE created_by LIKE 'z1_%'`)
      await pool.query(`DELETE FROM users WHERE id LIKE 'z1_%'`)
      await require('../db').closeDatabase()
    }
  })

  it('keeps community publication closed while supporting private draft and moderation queue', async () => {
    const privacyRejected = await request(app).post('/api/community/topics').set('X-Test-User', users.owner.id).send({ title: '我的成长主题', body: '请联系 13812345678 继续沟通', category: 'career', contentRating: 'general' })
    expect(privacyRejected.status).toBe(422)
    const draft = await request(app).post('/api/community/topics').set('X-Test-User', users.owner.id).send({ title: '我的成长主题', body: '我把一次沟通拆成了可观察的小步骤，并记录真实反馈。', category: 'career', contentRating: 'general' })
    expect(draft.status).toBe(201)
    expect(draft.body.authorAlias).toMatch(/^星友-/)
    const submitted = await request(app).post(`/api/community/topics/${draft.body.id}/submit`).set('X-Test-User', users.owner.id)
    expect(submitted.body.status).toBe('pending_review')
    const queue = await request(app).get('/api/community/moderation/queue').set('X-Test-User', users.moderator.id)
    expect(queue.body.some((item) => item.id === draft.body.id)).toBe(true)
    const publish = await request(app).post(`/api/community/moderation/${draft.body.id}/decision`).set('X-Test-User', users.moderator.id).send({ decision: 'publish' })
    expect(publish.status).toBe(409)
    const feed = await request(app).get('/api/community/topics?scope=public').set('X-Test-User', users.member.id)
    expect(feed.body).toEqual([])
    const alias = draft.body.authorAlias
    await request(app).post('/api/community/blocks').set('X-Test-User', users.member.id).send({ authorAlias: alias }).expect(201)
    const blocks = await request(app).get('/api/community/blocks').set('X-Test-User', users.member.id).expect(200)
    expect(blocks.body).toEqual([{ authorAlias: alias, blockedAt: expect.any(Number) }])
    await request(app).delete(`/api/community/blocks/${encodeURIComponent(alias)}`).set('X-Test-User', users.member.id).expect(204)
    await expect(request(app).get('/api/community/blocks').set('X-Test-User', users.member.id)).resolves.toMatchObject({ body: [] })
  })

  it('enforces operations allowlist and records versioned consent/artifacts', async () => {
    const denied = await request(app).get('/api/admin/operations/overview').set('X-Test-User', users.owner.id)
    expect(denied.status).toBe(403)
    const consent = await request(app).post('/api/privacy/consents').set('X-Test-User', users.owner.id).send({ purpose: 'personalization', policyVersion: 'privacy-v1', status: 'granted' })
    expect(consent.status).toBe(201)
    const artifact = await request(app).post('/api/admin/operations/artifacts').set('X-Test-User', users.moderator.id).send({ artifactType: 'release', name: 'z1-release', version: '1' })
    expect(artifact.status).toBe(201)
    const overview = await request(app).get('/api/admin/operations/overview').set('X-Test-User', users.moderator.id)
    expect(overview.status).toBe(200)
    expect(overview.body.runtime).toBeTruthy()
    const retention = await request(app).get('/api/admin/operations/retention').set('X-Test-User', users.moderator.id).expect(200)
    const consultationPolicy = retention.body.find((item) => item.data_class === 'consultation_content')
    expect(consultationPolicy).toBeTruthy()
    const updatedPolicy = await request(app).put('/api/admin/operations/retention/consultation_content').set('X-Test-User', users.moderator.id).send({ retentionDays: 365, deletionMode: 'delete', legalBasis: 'user_service', policyVersion: 'retention-v1' }).expect(200)
    expect(updatedPolicy.body).toMatchObject({ data_class: 'consultation_content', retention_days: 365, deletion_mode: 'delete' })
  })

  it('requires both enterprise gates and keeps employee workspaces owner-scoped', async () => {
    const closed = await request(app).post('/api/enterprise/tenants').set('X-Test-User', users.owner.id).send({ name: 'Z1 组织', region: 'cn-mainland' })
    expect(closed.status).toBe(409)
    process.env.ENTERPRISE_ENABLED = '1'
    process.env.ENTERPRISE_COMPLIANCE_APPROVED = '1'
    const tenant = await request(app).post('/api/enterprise/tenants').set('X-Test-User', users.owner.id).send({ name: 'Z1 组织', region: 'cn-mainland' })
    expect(tenant.status).toBe(201)
    const tenantId = tenant.body.id
    const member = await request(app).post(`/api/enterprise/tenants/${tenantId}/members`).set('X-Test-User', users.owner.id).send({ email: users.member.email, role: 'member' })
    expect(member.status).toBe(201)
    const members = await request(app).get(`/api/enterprise/tenants/${tenantId}/members`).set('X-Test-User', users.owner.id).expect(200)
    expect(members.body).toEqual(expect.arrayContaining([expect.objectContaining({ user_id: users.member.id, role: 'member', status: 'active' })]))
    await request(app).patch(`/api/enterprise/tenants/${tenantId}/members/${users.member.id}`).set('X-Test-User', users.owner.id).send({ role: 'member', status: 'suspended' }).expect(200)
    await request(app).patch(`/api/enterprise/tenants/${tenantId}/members/${users.member.id}`).set('X-Test-User', users.owner.id).send({ role: 'member', status: 'active' }).expect(200)
    await request(app).post(`/api/enterprise/tenants/${tenantId}/consents`).set('X-Test-User', users.owner.id).send({ purpose: 'employee_growth_advisor', status: 'granted' }).expect(201)
    const consents = await request(app).get(`/api/enterprise/tenants/${tenantId}/consents`).set('X-Test-User', users.owner.id).expect(200)
    expect(consents.body).toEqual([expect.objectContaining({ purpose: 'employee_growth_advisor', status: 'granted' })])
    const workspace = await request(app).post(`/api/enterprise/tenants/${tenantId}/workspaces`).set('X-Test-User', users.owner.id).send({ title: '提升反馈能力', objective: '每周记录一次可观察反馈' })
    expect(workspace.status).toBe(201)
    const memberView = await request(app).get(`/api/enterprise/tenants/${tenantId}/workspaces`).set('X-Test-User', users.member.id)
    expect(memberView.status).toBe(200)
    expect(memberView.body).toEqual([])
    const aggregate = await request(app).get(`/api/enterprise/tenants/${tenantId}/team-aggregate`).set('X-Test-User', users.owner.id)
    expect(aggregate.status).toBe(409)
  })
})
