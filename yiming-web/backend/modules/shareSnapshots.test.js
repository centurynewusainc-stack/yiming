import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'

import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const shareStatePath = path.join(process.cwd(), 'backend', 'data', 'share-state-shareSnapshots.test.json')

beforeEach(() => {
  process.env.SHARE_STATE_FILE = shareStatePath
  fs.rmSync(shareStatePath, { force: true })
  const modulePath = require.resolve('./shareSnapshots')
  delete require.cache[modulePath]
})

const loadShareSnapshotsRouter = ({ fresh = false } = {}) => {
  const modulePath = require.resolve('./shareSnapshots')

  if (fresh) {
    delete require.cache[modulePath]
  }

  return require('./shareSnapshots').createShareSnapshotsRouter
}

const createApp = ({ fresh = false } = {}) => {
  const app = express()
  app.use(express.json())
  const createShareSnapshotsRouter = loadShareSnapshotsRouter({ fresh })
  const router = createShareSnapshotsRouter()
  app.use('/api', router)
  app.use('/', router)
  return app
}

describe('shareSnapshots router', () => {
  it('public snapshot response excludes internal identifiers', async () => {
    const app = createApp()

    const anonResponse = await request(app).post('/api/anonymous-users')
    expect(anonResponse.status).toBe(201)

    const ownerId = anonResponse.body.id
    const snapshotResponse = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId,
        threadId: 'thread_demo',
        snapshot: {
          title: '一份感情关系咨询摘要',
          method: 'liuyao',
          methodLabel: '六爻占问',
          conclusion: '当前仍有牵连，但不宜急推关系。',
          basisSignals: ['世爻受制', '应爻不稳'],
          translation: '短期不适合直接摊牌。',
          action: '先稳定情绪。',
          timeline: '七天内先观察。',
          posterHook: '先稳住节奏，再看真实反馈',
        },
      })

    expect(snapshotResponse.status).toBe(201)

    const getResponse = await request(app).get(`/api/share-snapshots/${snapshotResponse.body.id}`)

    expect(getResponse.status).toBe(200)
    expect(getResponse.body.title).toBe('一份感情关系咨询摘要')
    expect(getResponse.body.method).toBe('liuyao')
    expect('ownerId' in getResponse.body).toBe(false)
    expect('threadId' in getResponse.body).toBe(false)
  })

  it('rewrites Chinese knowledge basis to framework labels and drops slugs', async () => {
    const app = createApp()
    const anonResponse = await request(app).post('/api/anonymous-users')
    const ownerId = anonResponse.body.id
    const snapshotResponse = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId,
        threadId: 'thread_knowledge',
        snapshot: {
          title: '知识标记脱敏',
          method: 'liuyao',
          methodLabel: '六爻占问',
          conclusion: '先看反馈。',
          basisSignals: [
            '知识依据：liuyao.yingqi-window',
            '知识依据：应期观察窗口',
            '用神：应爻',
          ],
          translation: '脱敏。',
          action: '小步验证。',
          timeline: '七天观察。',
          posterHook: '先稳住节奏',
        },
      })

    expect(snapshotResponse.status).toBe(201)
    const getResponse = await request(app).get(`/api/share-snapshots/${snapshotResponse.body.id}`)
    expect(getResponse.status).toBe(200)
    expect(getResponse.body.basisSignals).toEqual(['知识框架：应期观察窗口', '用神：应爻'])
    expect(getResponse.body.conclusion).not.toMatch(/知识依据/)
  })

  it('drops blank program signal shells from public snapshot basisSignals', async () => {
    const app = createApp()
    const anonResponse = await request(app).post('/api/anonymous-users')
    const ownerId = anonResponse.body.id
    const snapshotResponse = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId,
        threadId: 'thread_blank_shells',
        snapshot: {
          title: '空壳过滤',
          method: 'liuyao',
          methodLabel: '六爻占问',
          conclusion: '先看反馈。',
          basisSignals: ['伏吟：', '世应六冲：', '核心意象：', '用神：（）', '六亲：·', '用神：应爻', '六爻占问'],
          translation: '脱敏。',
          action: '小步验证。',
          timeline: '七天观察。',
          posterHook: '先低压力试探，再谈加码',
        },
      })

    expect(snapshotResponse.status).toBe(201)
    const getResponse = await request(app).get(`/api/share-snapshots/${snapshotResponse.body.id}`)
    expect(getResponse.status).toBe(200)
    expect(getResponse.body.basisSignals).toEqual(['用神：应爻', '六爻占问'])
  })

  it('replaces punctuation-only share prose with safe fallbacks', async () => {
    const app = createApp()
    const anonResponse = await request(app).post('/api/anonymous-users')
    const ownerId = anonResponse.body.id
    const snapshotResponse = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId,
        threadId: 'thread_punct_prose',
        snapshot: {
          title: '—',
          method: 'liuyao',
          methodLabel: '六爻占问',
          conclusion: '···',
          basisSignals: ['用神：应爻'],
          translation: '—',
          action: '·',
          timeline: '—',
          posterHook: '···',
        },
      })

    expect(snapshotResponse.status).toBe(201)
    const getResponse = await request(app).get(`/api/share-snapshots/${snapshotResponse.body.id}`)
    expect(getResponse.status).toBe(200)
    expect(getResponse.body.title).toBe('一份咨询摘要')
    expect(getResponse.body.conclusion).toBe('当前已有一份可分享摘要。')
    expect(getResponse.body.translation).toBe('这份摘要已做脱敏处理。')
    expect(getResponse.body.action).toBe('先从一个最小动作开始。')
    expect(getResponse.body.timeline).toBe('先观察近期变化。')
    expect(getResponse.body.posterHook).toBe('先稳住节奏，再看真实反馈')
  })

  it('strips mid-prose blank embeds from public snapshot conclusion', async () => {
    const app = createApp({ fresh: true })
    const anonResponse = await request(app).post('/api/anonymous-users')
    const ownerId = anonResponse.body.id
    const snapshotResponse = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId,
        threadId: 'thread_mid_prose_conclusion',
        snapshot: {
          title: '一份感情关系咨询摘要',
          method: 'liuyao',
          methodLabel: '六爻占问',
          conclusion: '当前仍有牵连。知识框架：— 建议先观察。程序线索：用神：—。再行动。',
          basisSignals: ['用神：应爻'],
          translation: '短期不适合直接摊牌。',
          action: '先稳定情绪。',
          timeline: '七天内先观察。',
          posterHook: '先稳住节奏，再看真实反馈',
        },
      })

    expect(snapshotResponse.status).toBe(201)
    const getResponse = await request(app).get(`/api/share-snapshots/${snapshotResponse.body.id}`)
    expect(getResponse.body.conclusion).toContain('当前仍有牵连')
    expect(getResponse.body.conclusion).toContain('建议先观察')
    expect(getResponse.body.conclusion).toContain('再行动')
    expect(getResponse.body.conclusion).not.toMatch(/知识框架/)
    expect(getResponse.body.conclusion).not.toMatch(/程序线索/)
    expect(getResponse.body.conclusion).not.toMatch(/用神：—/)
  })

  it('strips mid-prose blank embeds from public snapshot translation/action/timeline', async () => {
    const app = createApp({ fresh: true })
    const anonResponse = await request(app).post('/api/anonymous-users')
    const ownerId = anonResponse.body.id
    const snapshotResponse = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId,
        threadId: 'thread_mid_prose_fields',
        snapshot: {
          title: '一份感情关系咨询摘要',
          method: 'liuyao',
          methodLabel: '六爻占问',
          conclusion: '先稳住节奏。',
          basisSignals: ['用神：应爻'],
          translation: '白话解释。程序线索：用神：—。先观察。',
          action: '建议动作。知识框架：— 再验证。',
          timeline: '七天窗口。议题行动：—。继续看。',
          posterHook: '先稳住节奏，再看真实反馈',
        },
      })

    expect(snapshotResponse.status).toBe(201)
    const getResponse = await request(app).get(`/api/share-snapshots/${snapshotResponse.body.id}`)
    expect(getResponse.body.translation).toContain('白话解释')
    expect(getResponse.body.translation).toContain('先观察')
    expect(getResponse.body.translation).not.toMatch(/程序线索|用神：—/)
    expect(getResponse.body.action).toContain('建议动作')
    expect(getResponse.body.action).toContain('再验证')
    expect(getResponse.body.action).not.toMatch(/知识框架/)
    expect(getResponse.body.timeline).toContain('七天窗口')
    expect(getResponse.body.timeline).toContain('继续看')
    expect(getResponse.body.timeline).not.toMatch(/议题行动：—/)
  })

  it('rewrites stale knowledge framework slug baked into public snapshot basisSignals', async () => {
    const app = createApp()
    const anonResponse = await request(app).post('/api/anonymous-users')
    const ownerId = anonResponse.body.id
    const snapshotResponse = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId,
        threadId: 'thread_stale_framework',
        snapshot: {
          title: '旧框架 slug',
          method: 'liuyao',
          methodLabel: '六爻占问',
          conclusion: '先看反馈。',
          basisSignals: ['知识框架：liuyao.yingqi-window', '用神：应爻'],
          translation: '脱敏。',
          action: '小步验证。',
          timeline: '七天观察。',
          posterHook: '先稳住节奏',
        },
      })

    expect(snapshotResponse.status).toBe(201)
    const getResponse = await request(app).get(`/api/share-snapshots/${snapshotResponse.body.id}`)
    expect(getResponse.status).toBe(200)
    expect(getResponse.body.basisSignals).toEqual(['知识框架：应期观察窗口', '用神：应爻'])
    expect(getResponse.body.basisSignals.join(' ')).not.toMatch(/liuyao\.yingqi-window/)
  })

  it('strips knowledge basis snippets from share prose fields', async () => {
    const app = createApp()
    const anonResponse = await request(app).post('/api/anonymous-users')
    const ownerId = anonResponse.body.id
    const snapshotResponse = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId,
        threadId: 'thread_prose',
        snapshot: {
          title: '正文清洗。知识依据：liuyao.yingqi-window',
          method: 'liuyao',
          methodLabel: '六爻占问',
          conclusion: '先看反馈。知识依据：liuyao.yingqi-window 再观察。',
          basisSignals: ['用神：应爻'],
          translation: '白话。知识依据：应期观察窗口',
          action: '小步验证。知识依据：liuyao.yingqi-window',
          timeline: '七天观察。知识依据：liuyao.yingqi-window',
          posterHook: '先稳住节奏。知识依据：liuyao.yingqi-window',
        },
      })

    expect(snapshotResponse.status).toBe(201)
    const getResponse = await request(app).get(`/api/share-snapshots/${snapshotResponse.body.id}`)
    expect(getResponse.status).toBe(200)
    expect(getResponse.body.title).toBe('正文清洗。')
    expect(getResponse.body.conclusion).toBe('先看反馈。再观察。')
    expect(getResponse.body.posterHook).toBe('先稳住节奏。')
    expect(getResponse.body.translation).not.toMatch(/知识依据/)
    expect(getResponse.body.action).not.toMatch(/知识依据/)
    expect(getResponse.body.timeline).not.toMatch(/知识依据/)
  })

  it('share route returns html shell for public snapshots', async () => {
    const app = createApp({ fresh: true })

    const anonResponse = await request(app).post('/api/anonymous-users')
    const ownerId = anonResponse.body.id
    const snapshotResponse = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId,
        threadId: 'thread_demo',
        snapshot: {
          title: '一份感情关系咨询摘要',
          methodLabel: '六爻占问',
          conclusion: '当前仍有牵连，但不宜急推关系。',
          basisSignals: ['世爻受制', '应爻不稳'],
          translation: '短期不适合直接摊牌。',
          action: '先稳定情绪。',
          timeline: '七天内先观察。',
          posterHook: '先稳住节奏，再看真实反馈',
        },
      })

    const response = await request(app).get(`/share/${snapshotResponse.body.id}`)

    expect(response.status).toBe(200)
    expect(response.text).toMatch(/<div id="share-root"[^>]*data-snapshot-id="/)
    expect(response.text).toContain(snapshotResponse.body.id)
    expect(response.text).toMatch(/<script[\s>]/i)
    expect(response.text).toContain(`/api/share-snapshots/${snapshotResponse.body.id}`)
  })

  it('persists zhougong method and keeps dream boundary script in public share shell', async () => {
    const app = createApp()

    const anonResponse = await request(app).post('/api/anonymous-users')
    const ownerId = anonResponse.body.id
    const snapshotResponse = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId,
        threadId: 'thread_dream',
        snapshot: {
          title: '一份梦境解析咨询摘要',
          method: 'zhougong',
          methodLabel: '周公解梦',
          categoryLabel: '梦境解析',
          conclusion: '先稳住节奏',
          basisSignals: ['核心意象：考试', '情绪底色：情绪中性'],
          translation: '象征提醒',
          action: '睡前复盘一件未完成的事',
          timeline: '七天内观察是否反复',
          posterHook: '把梦当提醒，不当预言',
        },
      })

    expect(snapshotResponse.status).toBe(201)

    const getResponse = await request(app).get(`/api/share-snapshots/${snapshotResponse.body.id}`)
    expect(getResponse.status).toBe(200)
    expect(getResponse.body.method).toBe('zhougong')
    expect(getResponse.body.categoryLabel).toBe('梦境解析')

    const shellResponse = await request(app).get(`/share/${snapshotResponse.body.id}`)
    expect(shellResponse.status).toBe(200)
    expect(shellResponse.text).toContain('解梦阅读边界')
    expect(shellResponse.text).toContain('不是预言')
    expect(shellResponse.text).toContain('snapshot.categoryLabel')
  })

  it('persists and returns categoryActionHint for public snapshot and share shell', async () => {
    const app = createApp()

    const anonResponse = await request(app).post('/api/anonymous-users')
    const ownerId = anonResponse.body.id
    const snapshotResponse = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId,
        threadId: 'thread_action',
        snapshot: {
          title: '一份财富规划咨询摘要',
          method: 'qimen',
          methodLabel: '奇门决策',
          categoryLabel: '财富规划',
          conclusion: '先定止损',
          basisSignals: ['值使门：生门'],
          translation: '小步验证',
          action: '先写清观察窗口',
          timeline: '七天内先观察',
          posterHook: '先定止损与观察窗',
          categoryActionHint: '议题行动：先写清这笔收益的上限、止损与观察窗口；避免一次重仓或被短期波动绑架',
        },
      })

    expect(snapshotResponse.status).toBe(201)

    const getResponse = await request(app).get(`/api/share-snapshots/${snapshotResponse.body.id}`)
    expect(getResponse.status).toBe(200)
    expect(getResponse.body.categoryActionHint).toContain('议题行动')

    const shellResponse = await request(app).get(`/share/${snapshotResponse.body.id}`)
    expect(shellResponse.status).toBe(200)
    expect(shellResponse.text).toContain('snapshot.categoryActionHint')
  })

  it('replaces blank punctuation categoryActionHint with category fallback', async () => {
    const app = createApp({ fresh: true })

    const anonResponse = await request(app).post('/api/anonymous-users')
    const ownerId = anonResponse.body.id
    const snapshotResponse = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId,
        threadId: 'thread_blank_action',
        snapshot: {
          title: '一份财富规划咨询摘要',
          method: 'qimen',
          methodLabel: '奇门决策',
          categoryLabel: '财富规划',
          conclusion: '先定止损',
          basisSignals: ['值使门：生门'],
          translation: '小步验证',
          action: '先写清观察窗口',
          timeline: '七天内先观察',
          posterHook: '先定止损与观察窗',
          categoryActionHint: '议题行动：—',
        },
      })

    expect(snapshotResponse.status).toBe(201)

    const getResponse = await request(app).get(`/api/share-snapshots/${snapshotResponse.body.id}`)
    expect(getResponse.status).toBe(200)
    expect(getResponse.body.categoryActionHint).toContain('议题行动：')
    expect(getResponse.body.categoryActionHint).toMatch(/止损|观察窗口/)
    expect(getResponse.body.categoryActionHint).not.toMatch(/议题行动：—/)

    const shellResponse = await request(app).get(`/share/${snapshotResponse.body.id}`)
    expect(shellResponse.status).toBe(200)
    expect(shellResponse.text).toMatch(/止损|观察窗口/)
    expect(shellResponse.text).toContain('actionLabel')
  })

  it('restores anonymous users and snapshots from persisted state on a fresh app instance', async () => {
    const firstApp = createApp({ fresh: true })

    const anonResponse = await request(firstApp).post('/api/anonymous-users')
    expect(anonResponse.status).toBe(201)

    const ownerId = anonResponse.body.id
    const snapshotResponse = await request(firstApp)
      .post('/api/share-snapshots')
      .send({
        ownerId,
        threadId: 'thread_demo',
        snapshot: {
          title: '一份感情关系咨询摘要',
          methodLabel: '六爻占问',
          conclusion: '当前仍有牵连，但不宜急推关系。',
          basisSignals: ['世爻受制', '应爻不稳'],
          translation: '短期不适合直接摊牌。',
          action: '先稳定情绪。',
          timeline: '七天内先观察。',
          posterHook: '先稳住节奏，再看真实反馈',
        },
      })

    expect(snapshotResponse.status).toBe(201)

    const secondApp = createApp({ fresh: true })
    const restoredResponse = await request(secondApp).get(`/api/share-snapshots/${snapshotResponse.body.id}`)

    expect(restoredResponse.status).toBe(200)
    expect(restoredResponse.body.id).toBe(snapshotResponse.body.id)

    const persistedState = JSON.parse(fs.readFileSync(shareStatePath, 'utf8'))
    expect(Array.isArray(persistedState.anonymousUsers)).toBe(true)
    expect(Array.isArray(persistedState.shareSnapshots)).toBe(true)
    expect(persistedState.shareSnapshots[0].id).toBe(snapshotResponse.body.id)
  })

  it('share fallback html includes a boot script for direct-open rendering', async () => {
    const app = createApp()

    const anonResponse = await request(app).post('/api/anonymous-users')
    expect(anonResponse.status).toBe(201)

    const ownerId = anonResponse.body.id
    const snapshotResponse = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId,
        threadId: 'thread_demo',
        snapshot: {
          title: '一份感情关系咨询摘要',
          methodLabel: '六爻占问',
          conclusion: '当前仍有牵连，但不宜急推关系。',
          basisSignals: ['世爻受制', '应爻不稳'],
          translation: '短期不适合直接摊牌。',
          action: '先稳定情绪。',
          timeline: '七天内先观察。',
          posterHook: '先稳住节奏，再看真实反馈',
        },
      })

    expect(snapshotResponse.status).toBe(201)

    const response = await request(app).get(`/share/${snapshotResponse.body.id}`)

    expect(response.status).toBe(200)
    expect(response.text).toMatch(/<script[\s>]/i)
    expect(response.text).toMatch(/share-root/)
    expect(response.text).toMatch(/fetch\(/)
  })

  it('escapes public snapshot content before rendering it into the share shell', async () => {
    const app = createApp()
    const anonResponse = await request(app).post('/api/anonymous-users')

    const snapshotResponse = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId: anonResponse.body.id,
        threadId: 'thread_html',
        snapshot: {
          title: '<img src=x onerror=alert(1)>',
          methodLabel: '六爻占问',
          conclusion: '<script>alert(1)</script>',
        },
      })

    expect(snapshotResponse.status).toBe(201)
    const response = await request(app).get(`/share/${snapshotResponse.body.id}`)

    expect(response.text).toContain('const escapeHtml')
    expect(response.text).toContain('&lt;')
  })

  it('persists and returns preferredStyle on public snapshots', async () => {
    const app = createApp()
    const anonResponse = await request(app).post('/api/anonymous-users')
    const snapshotResponse = await request(app)
      .post('/api/share-snapshots')
      .send({
        ownerId: anonResponse.body.id,
        threadId: 'thread_style',
        snapshot: {
          title: '一份事业发展咨询摘要',
          method: 'qimen',
          methodLabel: '奇门遁甲',
          preferredStyle: 'gentle',
          preferredStyleLabel: '温和安抚',
          conclusion: '先稳住节奏。',
          basisSignals: ['值使：休门'],
          translation: '先低风险试探。',
          action: '列可验证条件。',
          timeline: '七天内观察。',
          posterHook: '先找对入口，再决定是否加压',
        },
      })

    expect(snapshotResponse.status).toBe(201)
    const getResponse = await request(app).get(`/api/share-snapshots/${snapshotResponse.body.id}`)
    expect(getResponse.status).toBe(200)
    expect(getResponse.body.preferredStyle).toBe('gentle')
    expect(getResponse.body.preferredStyleLabel).toBe('温和安抚')
  })
})
