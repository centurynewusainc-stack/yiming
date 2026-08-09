import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'

import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const shareStatePath = path.join(process.cwd(), 'backend', 'data', 'share-state-auth.test.json')
const authStatePath = path.join(process.cwd(), 'backend', 'data', 'auth-state-auth.test.json')

const MODULES_TO_RESET = ['./auth', './authStore', './consultationSync', './shareSnapshots', './shareStore']

beforeEach(() => {
  process.env.SHARE_STATE_FILE = shareStatePath
  process.env.AUTH_STATE_FILE = authStatePath
  fs.rmSync(shareStatePath, { force: true })
  fs.rmSync(authStatePath, { force: true })
  for (const mod of MODULES_TO_RESET) {
    delete require.cache[require.resolve(mod)]
  }
})

const createApp = () => {
  const app = express()
  app.use(express.json())
  app.use('/api', require('./shareSnapshots').createShareSnapshotsRouter())
  app.use('/api', require('./consultationSync').createConsultationSyncRouter())
  app.use('/api', require('./auth').createAuthRouter())
  return app
}

const syncPayload = (ownerId, threadId, updatedAt = Date.now()) => ({
  ownerId,
  thread: {
    threadId,
    method: 'liuyao',
    category: 'relationship',
    title: '一份感情关系咨询摘要',
    summary: '当前仍有牵连，但不宜急推关系。',
    isUnlocked: true,
    updatedAt,
    detail: {
      verdict: { level: 'steady' },
      resultCard: { headline: '先稳住节奏' },
      whyThisMatters: { text: '避免误判' },
      evidence: { items: ['世爻受制'] },
      translation: { text: '先观察' },
      actionLinks: [{ label: '先稳定情绪' }],
      timing: { window: '7 days' },
      warnings: ['不要高频联系'],
    },
  },
})

const register = (app, overrides = {}) =>
  request(app)
    .post('/api/auth/register')
    .send({ email: 'demo@example.com', password: 'password-123', ...overrides })

const sessionCookie = (response) => response.headers['set-cookie']?.[0]?.split(';')[0]

describe('auth router', () => {
  it('registers a new account and returns a usable session', async () => {
    const app = createApp()

    const response = await register(app)

    expect(response.status).toBe(201)
    expect(response.body.user.email).toBe('demo@example.com')
    expect(response.body.user.id).toMatch(/^user_/)
    expect(response.body.user.passwordHash).toBeUndefined()
    expect(response.body.token).toBeUndefined()
    expect(sessionCookie(response)).toMatch(/^yiming_session=/)
    expect(response.body.expiresAt).toBeGreaterThan(Date.now())

    const me = await request(app).get('/api/auth/me').set('Cookie', sessionCookie(response))
    expect(me.status).toBe(200)
    expect(me.body.user.id).toBe(response.body.user.id)
  })

  it('normalizes email casing and rejects duplicate registration', async () => {
    const app = createApp()

    const first = await register(app, { email: 'Demo@Example.COM ' })
    expect(first.status).toBe(201)
    expect(first.body.user.email).toBe('demo@example.com')

    const duplicate = await register(app, { email: 'demo@example.com' })
    expect(duplicate.status).toBe(409)
  })

  it('rejects invalid email and weak passwords', async () => {
    const app = createApp()

    const badEmail = await register(app, { email: 'not-an-email' })
    expect(badEmail.status).toBe(400)

    const shortPassword = await register(app, { password: 'short' })
    expect(shortPassword.status).toBe(400)
  })

  it('logs in with correct credentials and rejects wrong ones with a generic message', async () => {
    const app = createApp()
    await register(app)

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'demo@example.com', password: 'password-123' })
    expect(login.status).toBe(200)
    expect(login.body.user.email).toBe('demo@example.com')
    expect(login.body.token).toBeUndefined()
    expect(sessionCookie(login)).toMatch(/^yiming_session=/)

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'demo@example.com', password: 'wrong-password' })
    expect(wrongPassword.status).toBe(401)
    expect(wrongPassword.body.error).toBe('邮箱或密码不正确')

    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'password-123' })
    expect(unknownEmail.status).toBe(401)
    expect(unknownEmail.body.error).toBe('邮箱或密码不正确')
  })

  it('logs out idempotently and rejects the revoked token afterwards', async () => {
    const app = createApp()
    const registered = await register(app)
    const token = sessionCookie(registered)

    const logout = await request(app).post('/api/auth/logout').set('Cookie', token)
    expect(logout.status).toBe(204)

    const meAfter = await request(app).get('/api/auth/me').set('Cookie', token)
    expect(meAfter.status).toBe(401)

    const logoutAgain = await request(app).post('/api/auth/logout').set('Cookie', token)
    expect(logoutAgain.status).toBe(204)
  })

  it('rejects me and bind requests without a valid session', async () => {
    const app = createApp()

    const me = await request(app).get('/api/auth/me')
    expect(me.status).toBe(401)

    const bind = await request(app).post('/api/auth/bind-anonymous').send({ anonymousOwnerId: 'anon_x' })
    expect(bind.status).toBe(401)
  })

  it('migrates anonymous consultation records and share snapshots on register', async () => {
    const app = createApp()

    const anon = await request(app).post('/api/anonymous-users')
    const anonId = anon.body.id

    await request(app).post('/api/consultations/sync').send(syncPayload(anonId, 'thread_a'))
    const snapshot = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId: anonId,
        threadId: 'thread_a',
        snapshot: { title: '分享标题', conclusion: '结论' },
      })
    expect(snapshot.status).toBe(201)

    const registered = await register(app, { anonymousOwnerId: anonId })
    expect(registered.status).toBe(201)
    expect(registered.body.migratedConsultations).toBe(1)
    expect(registered.body.migratedSnapshots).toBe(1)
    expect(registered.body.user.boundAnonymousOwnerIds).toContain(anonId)

    const accountId = registered.body.user.id
    const token = sessionCookie(registered)
    const list = await request(app).get('/api/consultations').query({ ownerId: accountId })
    expect(list.status).toBe(200)
    expect(list.body).toHaveLength(1)
    expect(list.body[0].ownerId).toBe(accountId)

    const anonList = await request(app).get('/api/consultations').query({ ownerId: anonId })
    expect(anonList.body).toHaveLength(0)

    // 迁移后匿名 owner 不再是合法分享 owner；账号是
    const anonSnapshot = await request(app)
      .post('/api/share-snapshots')
      .send({ ownerId: anonId, threadId: 'thread_b', snapshot: { title: 't', conclusion: 'c' } })
    expect(anonSnapshot.status).toBe(404)

    const accountSnapshot = await request(app)
      .post('/api/share-snapshots')
      .set('Cookie', token)
      .send({ ownerId: accountId, threadId: 'thread_b', snapshot: { title: 't', conclusion: 'c' } })
    expect(accountSnapshot.status).toBe(201)
  })

  it('bind-anonymous is idempotent and keeps the newer account-side record', async () => {
    const app = createApp()
    const registered = await register(app)
    const token = sessionCookie(registered)
    const accountId = registered.body.user.id

    // 账号侧已有较新的 thread_a
    await request(app)
      .post('/api/consultations/sync')
      .send(syncPayload(accountId, 'thread_a', 2000))

    const anon = await request(app).post('/api/anonymous-users')
    const anonId = anon.body.id
    // 匿名侧 thread_a 较旧，thread_b 独有
    await request(app).post('/api/consultations/sync').send(syncPayload(anonId, 'thread_a', 1000))
    await request(app).post('/api/consultations/sync').send(syncPayload(anonId, 'thread_b', 1500))

    const bind = await request(app)
      .post('/api/auth/bind-anonymous')
      .set('Cookie', token)
      .send({ anonymousOwnerId: anonId })
    expect(bind.status).toBe(200)
    expect(bind.body.migratedConsultations).toBe(1)

    const list = await request(app).get('/api/consultations').query({ ownerId: accountId })
    const byThread = Object.fromEntries(list.body.map((item) => [item.threadId, item]))
    expect(byThread.thread_a.updatedAt).toBe(2000)
    expect(byThread.thread_b).toBeDefined()

    const bindAgain = await request(app)
      .post('/api/auth/bind-anonymous')
      .set('Cookie', token)
      .send({ anonymousOwnerId: anonId })
    expect(bindAgain.status).toBe(200)
    expect(bindAgain.body.migratedConsultations).toBe(0)
  })

  it('rejects binding itself or empty anonymous owner ids', async () => {
    const app = createApp()
    const registered = await register(app)
    const token = sessionCookie(registered)

    const bindSelf = await request(app)
      .post('/api/auth/bind-anonymous')
      .set('Cookie', token)
      .send({ anonymousOwnerId: registered.body.user.id })
    expect(bindSelf.status).toBe(400)

    const bindEmpty = await request(app)
      .post('/api/auth/bind-anonymous')
      .set('Cookie', token)
      .send({ anonymousOwnerId: '   ' })
    expect(bindEmpty.status).toBe(400)
  })
})
