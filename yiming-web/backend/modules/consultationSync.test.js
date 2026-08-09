import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'

import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const shareStatePath = path.join(process.cwd(), 'backend', 'data', 'share-state-consultationSync.test.json')

beforeEach(() => {
  process.env.SHARE_STATE_FILE = shareStatePath
  fs.rmSync(shareStatePath, { force: true })
  const modulePath = require.resolve('./consultationSync')
  delete require.cache[modulePath]
})

const loadConsultationSyncRouter = ({ fresh = false } = {}) => {
  const modulePath = require.resolve('./consultationSync')

  if (fresh) {
    delete require.cache[modulePath]
  }

  return require('./consultationSync').createConsultationSyncRouter
}

const createApp = ({ fresh = false } = {}) => {
  const app = express()
  app.use(express.json())
  const createConsultationSyncRouter = loadConsultationSyncRouter({ fresh })
  const router = createConsultationSyncRouter()
  app.use('/api', router)
  return app
}

const validPayload = {
  ownerId: 'anon_demo',
  thread: {
    threadId: 'thread_demo',
    method: 'liuyao',
    category: 'relationship',
    preferredStyle: 'gentle',
    title: '一份感情关系咨询摘要',
    summary: '当前仍有牵连，但不宜急推关系。',
    isUnlocked: true,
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
}

describe('consultationSync router', () => {
  it('rejects sync payloads missing unlocked flag or detail object', async () => {
    const app = createApp({ fresh: true })

    const missingUnlockedResponse = await request(app)
      .post('/api/consultations/sync')
      .send({
        ownerId: validPayload.ownerId,
        thread: {
          ...validPayload.thread,
          isUnlocked: undefined,
        },
      })

    expect(missingUnlockedResponse.status).toBe(400)

    const missingDetailResponse = await request(app)
      .post('/api/consultations/sync')
      .send({
        ownerId: validPayload.ownerId,
        thread: {
          ...validPayload.thread,
          detail: undefined,
        },
      })

    expect(missingDetailResponse.status).toBe(400)
  })

  it('stores synced records with detail and unlocked state and requires ownerId for reads', async () => {
    const app = createApp({ fresh: true })

    const createResponse = await request(app).post('/api/consultations/sync').send(validPayload)

    expect(createResponse.status).toBe(201)
    expect(createResponse.body.success).toBe(true)
    expect(createResponse.body.recordId).toMatch(/^consult_/)

    const listMissingOwnerResponse = await request(app).get('/api/consultations')
    expect(listMissingOwnerResponse.status).toBe(400)

    const detailMissingOwnerResponse = await request(app).get('/api/consultations/thread_demo')
    expect(detailMissingOwnerResponse.status).toBe(400)

    const listResponse = await request(app).get('/api/consultations').query({ ownerId: 'anon_demo' })

    expect(listResponse.status).toBe(200)
    expect(listResponse.body).toHaveLength(1)
    expect(listResponse.body[0]).toMatchObject({
      ownerId: 'anon_demo',
      threadId: 'thread_demo',
      method: 'liuyao',
      category: 'relationship',
      preferredStyle: 'gentle',
      title: '一份感情关系咨询摘要',
      summary: '当前仍有牵连，但不宜急推关系。',
      isUnlocked: true,
    })
    expect('detail' in listResponse.body[0]).toBe(false)
    expect(listResponse.body[0].basisSignals).toEqual(['世爻受制'])
    expect(typeof listResponse.body[0].updatedAt).toBe('number')

    const detailResponse = await request(app).get('/api/consultations/thread_demo').query({ ownerId: 'anon_demo' })

    expect(detailResponse.status).toBe(200)
    expect(detailResponse.body).toMatchObject({
      id: createResponse.body.recordId,
      ownerId: 'anon_demo',
      threadId: 'thread_demo',
      method: 'liuyao',
      category: 'relationship',
      preferredStyle: 'gentle',
      title: '一份感情关系咨询摘要',
      summary: '当前仍有牵连，但不宜急推关系。',
      isUnlocked: true,
      detail: validPayload.thread.detail,
    })
  })

  it('ignores later locked sync so unlocked cloud state stays monotone', async () => {
    const app = createApp({ fresh: true })

    const unlocked = await request(app).post('/api/consultations/sync').send(validPayload)
    expect(unlocked.status).toBe(201)

    const lockedReplay = await request(app)
      .post('/api/consultations/sync')
      .send({
        ...validPayload,
        thread: {
          ...validPayload.thread,
          isUnlocked: false,
          title: '被晚到锁定 sync 覆盖的标题',
          summary: '被覆盖的免费摘要',
          detail: {
            ...validPayload.thread.detail,
            verdict: { title: '免费', conclusion: '不应覆盖已解锁详情' },
          },
        },
      })

    expect(lockedReplay.status).toBe(200)
    expect(lockedReplay.body.recordId).toBe(unlocked.body.recordId)

    const detailResponse = await request(app)
      .get('/api/consultations/thread_demo')
      .query({ ownerId: 'anon_demo' })

    expect(detailResponse.status).toBe(200)
    expect(detailResponse.body.isUnlocked).toBe(true)
    expect(detailResponse.body.title).toBe('一份感情关系咨询摘要')
    expect(detailResponse.body.summary).toBe('当前仍有牵连，但不宜急推关系。')
    expect(detailResponse.body.detail?.verdict?.conclusion).not.toBe('不应覆盖已解锁详情')
  })

  it('ignores stale sync with older client updatedAt after method switch', async () => {
    const app = createApp({ fresh: true })
    const base = {
      ...validPayload,
      thread: { ...validPayload.thread, threadId: 'thread_order', isUnlocked: false },
    }

    const newer = await request(app)
      .post('/api/consultations/sync')
      .send({
        ...base,
        thread: {
          ...base.thread,
          method: 'qimen',
          title: '奇门版',
          updatedAt: 200,
        },
      })
    expect(newer.status).toBe(201)

    const stale = await request(app)
      .post('/api/consultations/sync')
      .send({
        ...base,
        thread: {
          ...base.thread,
          method: 'liuyao',
          title: '六爻旧版',
          updatedAt: 100,
        },
      })
    expect(stale.status).toBe(200)

    const detail = await request(app)
      .get('/api/consultations/thread_order')
      .query({ ownerId: 'anon_demo' })

    expect(detail.status).toBe(200)
    expect(detail.body.method).toBe('qimen')
    expect(detail.body.title).toBe('奇门版')
    expect(detail.body.updatedAt).toBe(200)
  })

  it('rewrites Chinese knowledge basis and known slugs in list basisSignals', async () => {
    const app = createApp({ fresh: true })
    await request(app)
      .post('/api/consultations/sync')
      .send({
        ...validPayload,
        thread: {
          ...validPayload.thread,
          threadId: 'thread_knowledge',
          detail: {
            ...validPayload.thread.detail,
            evidence: {
              items: [
                '知识依据：liuyao.yingqi-window',
                '知识依据：应期观察窗口',
                '用神：应爻',
                '应期窗口：7天',
                '知识依据：unknown.topic-slug',
              ],
            },
          },
        },
      })

    const listResponse = await request(app).get('/api/consultations').query({ ownerId: 'anon_demo' })
    expect(listResponse.status).toBe(200)
    const item = listResponse.body.find((record) => record.threadId === 'thread_knowledge')
    expect(item.basisSignals).toEqual([
      '知识框架：应期观察窗口',
      '用神：应爻',
      '应期窗口：7天',
    ])

    const detailResponse = await request(app)
      .get('/api/consultations/thread_knowledge')
      .query({ ownerId: 'anon_demo' })
    expect(detailResponse.status).toBe(200)
    expect(detailResponse.body.detail.evidence.items).toEqual([
      '知识框架：应期观察窗口',
      '用神：应爻',
      '应期窗口：7天',
    ])
  })

  it('drops blank program signal shells from synced list/detail basisSignals', async () => {
    const app = createApp({ fresh: true })
    await request(app)
      .post('/api/consultations/sync')
      .send({
        ...validPayload,
        thread: {
          ...validPayload.thread,
          threadId: 'thread_blank_shells',
          detail: {
            ...validPayload.thread.detail,
            evidence: {
              items: ['伏吟：', '世应六冲：', '核心意象：', '用神：应爻', '六爻占问'],
            },
          },
        },
      })

    const listResponse = await request(app).get('/api/consultations').query({ ownerId: 'anon_demo' })
    expect(listResponse.status).toBe(200)
    const item = listResponse.body.find((record) => record.threadId === 'thread_blank_shells')
    expect(item.basisSignals).toEqual(['用神：应爻', '六爻占问'])

    const detailResponse = await request(app)
      .get('/api/consultations/thread_blank_shells')
      .query({ ownerId: 'anon_demo' })
    expect(detailResponse.status).toBe(200)
    expect(detailResponse.body.detail.evidence.items).toEqual(['用神：应爻', '六爻占问'])
  })

  it('drops blank punctuation knowledge framework shells from synced basisSignals', async () => {
    const app = createApp({ fresh: true })
    await request(app)
      .post('/api/consultations/sync')
      .send({
        ...validPayload,
        thread: {
          ...validPayload.thread,
          threadId: 'thread_blank_framework',
          detail: {
            ...validPayload.thread.detail,
            evidence: {
              items: ['知识框架：—', '知识依据：···', '用神：应爻', '六爻占问'],
            },
          },
        },
      })

    const listResponse = await request(app).get('/api/consultations').query({ ownerId: 'anon_demo' })
    const item = listResponse.body.find((record) => record.threadId === 'thread_blank_framework')
    expect(item.basisSignals).toEqual(['用神：应爻', '六爻占问'])
    expect(item.basisSignals.join(' ')).not.toMatch(/知识框架/)

    const detailResponse = await request(app)
      .get('/api/consultations/thread_blank_framework')
      .query({ ownerId: 'anon_demo' })
    expect(detailResponse.body.detail.evidence.items).toEqual(['用神：应爻', '六爻占问'])
  })

  it('strips bare punctuation program embeds from synced summary', async () => {
    const app = createApp({ fresh: true })
    const syncResponse = await request(app)
      .post('/api/consultations/sync')
      .send({
        ...validPayload,
        thread: {
          ...validPayload.thread,
          threadId: 'thread_blank_program_embed',
          summary: '当前仍有牵连。 程序线索：— 议题行动：先观察反馈',
        },
      })
    expect([200, 201]).toContain(syncResponse.status)

    const listResponse = await request(app).get('/api/consultations').query({ ownerId: 'anon_demo' })
    const item = listResponse.body.find((record) => record.threadId === 'thread_blank_program_embed')
    expect(item.summary).toContain('当前仍有牵连')
    expect(item.summary).toContain('议题行动：先观察反馈')
    expect(item.summary).not.toMatch(/程序线索/)

    const detailResponse = await request(app)
      .get('/api/consultations/thread_blank_program_embed')
      .query({ ownerId: 'anon_demo' })
    expect(detailResponse.body.summary).not.toMatch(/程序线索/)
  })

  it('strips bare punctuation category action embeds from synced summary', async () => {
    const app = createApp({ fresh: true })
    const syncResponse = await request(app)
      .post('/api/consultations/sync')
      .send({
        ...validPayload,
        thread: {
          ...validPayload.thread,
          threadId: 'thread_blank_action_embed',
          summary: '当前仍有牵连。 议题行动：—',
        },
      })
    expect([200, 201]).toContain(syncResponse.status)

    const listResponse = await request(app).get('/api/consultations').query({ ownerId: 'anon_demo' })
    const item = listResponse.body.find((record) => record.threadId === 'thread_blank_action_embed')
    expect(item.summary).toContain('当前仍有牵连')
    expect(item.summary).not.toMatch(/议题行动/)
  })

  it('strips mid-prose blank embed shells from synced summary without eating following text', async () => {
    const app = createApp({ fresh: true })
    const syncResponse = await request(app)
      .post('/api/consultations/sync')
      .send({
        ...validPayload,
        thread: {
          ...validPayload.thread,
          threadId: 'thread_mid_prose_blank_embed',
          summary: '当前仍有牵连。知识框架：— 建议先观察。程序线索：用神：—。再行动。',
        },
      })
    expect([200, 201]).toContain(syncResponse.status)

    const listResponse = await request(app).get('/api/consultations').query({ ownerId: 'anon_demo' })
    const item = listResponse.body.find((record) => record.threadId === 'thread_mid_prose_blank_embed')
    expect(item.summary).toContain('当前仍有牵连')
    expect(item.summary).toContain('建议先观察')
    expect(item.summary).toContain('再行动')
    expect(item.summary).not.toMatch(/知识框架/)
    expect(item.summary).not.toMatch(/程序线索/)
    expect(item.summary).not.toMatch(/用神：—/)
  })

  it('falls back knowledge-only synced title/summary after prose sanitize', async () => {
    const app = createApp({ fresh: true })
    const syncResponse = await request(app)
      .post('/api/consultations/sync')
      .send({
        ...validPayload,
        thread: {
          ...validPayload.thread,
          threadId: 'thread_knowledge_only_title',
          title: '知识依据：liuyao.yingqi-window',
          summary: '知识依据：bazi.day-master-strength',
        },
      })
    expect([200, 201]).toContain(syncResponse.status)

    const listResponse = await request(app).get('/api/consultations').query({ ownerId: 'anon_demo' })
    expect(listResponse.status).toBe(200)
    const item = listResponse.body.find((record) => record.threadId === 'thread_knowledge_only_title')
    expect(item.title).toBe('咨询记录')
    expect(item.summary).toBe('')
  })

  it('rejects punctuation-only synced title/summary at ingress', async () => {
    const app = createApp({ fresh: true })
    const response = await request(app)
      .post('/api/consultations/sync')
      .send({
        ...validPayload,
        thread: {
          ...validPayload.thread,
          threadId: 'thread_punct_title',
          title: '—',
          summary: '···',
        },
      })
    expect(response.status).toBe(400)
  })

  it('strips knowledge basis snippets from synced title/summary and detail prose', async () => {
    const app = createApp({ fresh: true })
    await request(app)
      .post('/api/consultations/sync')
      .send({
        ...validPayload,
        thread: {
          ...validPayload.thread,
          threadId: 'thread_prose',
          title: '先看反馈。知识依据：liuyao.yingqi-window',
          summary: '当前仍有牵连。知识依据：liuyao.yingqi-window 再观察。',
          detail: {
            ...validPayload.thread.detail,
            verdict: {
              title: '判断。知识依据：liuyao.yingqi-window',
              conclusion: '先看反馈。知识依据：liuyao.yingqi-window 再观察。',
            },
            evidence: {
              explanation: '依据。知识依据：liuyao.yingqi-window',
              items: ['用神：应爻'],
            },
            translation: { text: '白话。知识依据：应期观察窗口' },
            whyThisMatters: {
              text: '为何重要。知识依据：liuyao.yingqi-window',
              summary: '总览。知识依据：liuyao.yingqi-window',
              reasons: ['线索一。知识依据：liuyao.yingqi-window', '线索二'],
            },
            resultCard: {
              title: '重点。知识依据：liuyao.yingqi-window',
              items: [
                {
                  label: '用神。知识依据：liuyao.yingqi-window',
                  value: '应爻。知识依据：liuyao.yingqi-window',
                },
              ],
            },
            timing: {
              title: '时间窗。知识依据：liuyao.yingqi-window',
              summary: '七天内观察。知识依据：liuyao.yingqi-window',
              reasons: ['应期提示。知识依据：应期观察窗口'],
              windows: [
                {
                  label: '近七日。知识依据：liuyao.yingqi-window',
                  text: '先验证。知识依据：liuyao.yingqi-window',
                },
              ],
            },
            actionLinks: [
              {
                label: '先稳定情绪',
                plainLanguage: '小步验证。知识依据：liuyao.yingqi-window',
                action: '先观察。知识依据：liuyao.yingqi-window',
                evidence: ['知识依据：liuyao.yingqi-window'],
              },
            ],
            warnings: ['知识依据：liuyao.yingqi-window 不要写成精确日期'],
          },
        },
      })

    const listResponse = await request(app).get('/api/consultations').query({ ownerId: 'anon_demo' })
    const item = listResponse.body.find((record) => record.threadId === 'thread_prose')
    expect(item.title).toBe('先看反馈。')
    expect(item.summary).toBe('当前仍有牵连。再观察。')
    expect(item.title).not.toMatch(/知识依据/)
    expect(item.summary).not.toMatch(/知识依据/)

    const detailResponse = await request(app)
      .get('/api/consultations/thread_prose')
      .query({ ownerId: 'anon_demo' })
    expect(detailResponse.status).toBe(200)
    expect(detailResponse.body.detail.verdict.conclusion).toBe('先看反馈。再观察。')
    expect(detailResponse.body.detail.evidence.explanation).toBe('依据。')
    expect(detailResponse.body.detail.translation.text).toBe('白话。')
    expect(detailResponse.body.detail.whyThisMatters.text).toBe('为何重要。')
    expect(detailResponse.body.detail.whyThisMatters.summary).toBe('总览。')
    expect(detailResponse.body.detail.whyThisMatters.reasons).toEqual(['线索一。', '线索二'])
    expect(detailResponse.body.detail.resultCard.title).toBe('重点。')
    expect(detailResponse.body.detail.resultCard.items[0]).toEqual({
      label: '用神。',
      value: '应爻。',
    })
    expect(detailResponse.body.detail.timing.title).toBe('时间窗。')
    expect(detailResponse.body.detail.timing.summary).toBe('七天内观察。')
    expect(detailResponse.body.detail.timing.reasons).toEqual(['应期提示。'])
    expect(detailResponse.body.detail.timing.windows[0]).toEqual({
      label: '近七日。',
      text: '先验证。',
    })
    expect(detailResponse.body.detail.actionLinks[0].plainLanguage).toBe('小步验证。')
    expect(detailResponse.body.detail.actionLinks[0].evidence).toEqual(['知识框架：应期观察窗口'])
    expect(detailResponse.body.detail.warnings[0]).toBe('不要写成精确日期')
    expect(JSON.stringify(detailResponse.body)).not.toMatch(/知识依据：liuyao/)
  })

  it('drops blank string actionLinks.evidence shells from synced detail', async () => {
    const app = createApp({ fresh: true })
    await request(app)
      .post('/api/consultations/sync')
      .send({
        ...validPayload,
        thread: {
          ...validPayload.thread,
          threadId: 'thread_blank_action_evidence',
          detail: {
            ...validPayload.thread.detail,
            actionLinks: [
              {
                label: '先稳定情绪',
                plainLanguage: '小步验证',
                action: '先观察',
                evidence: '用神：—',
              },
              {
                label: '再对齐',
                plainLanguage: '看反馈',
                action: '低频试探',
                evidence: '伏吟：',
              },
              {
                label: '可执行',
                plainLanguage: '落到动作',
                action: '写清窗口',
                evidence: '用神：应爻',
              },
              {
                label: '框架改写',
                plainLanguage: '看应期',
                action: '先观察',
                evidence: '知识依据：liuyao.yingqi-window',
              },
            ],
          },
        },
      })

    const detailResponse = await request(app)
      .get('/api/consultations/thread_blank_action_evidence')
      .query({ ownerId: 'anon_demo' })
    expect(detailResponse.status).toBe(200)
    expect(detailResponse.body.detail.actionLinks[0].evidence).toBe('')
    expect(detailResponse.body.detail.actionLinks[1].evidence).toBe('')
    expect(detailResponse.body.detail.actionLinks[2].evidence).toBe('用神：应爻')
    expect(detailResponse.body.detail.actionLinks[3].evidence).toBe('知识框架：应期观察窗口')
  })

  it('strips mid-prose blank embeds from synced verdict.conclusion', async () => {
    const app = createApp({ fresh: true })
    await request(app)
      .post('/api/consultations/sync')
      .send({
        ...validPayload,
        thread: {
          ...validPayload.thread,
          threadId: 'thread_blank_verdict_conclusion',
          detail: {
            ...validPayload.thread.detail,
            verdict: {
              title: '判断',
              conclusion: '当前仍有牵连。知识框架：— 建议先观察。程序线索：用神：—。再行动。',
            },
          },
        },
      })

    const detailResponse = await request(app)
      .get('/api/consultations/thread_blank_verdict_conclusion')
      .query({ ownerId: 'anon_demo' })
    expect(detailResponse.status).toBe(200)
    expect(detailResponse.body.detail.verdict.conclusion).toContain('当前仍有牵连')
    expect(detailResponse.body.detail.verdict.conclusion).toContain('建议先观察')
    expect(detailResponse.body.detail.verdict.conclusion).toContain('再行动')
    expect(detailResponse.body.detail.verdict.conclusion).not.toMatch(/知识框架/)
    expect(detailResponse.body.detail.verdict.conclusion).not.toMatch(/程序线索/)
    expect(detailResponse.body.detail.verdict.conclusion).not.toMatch(/用神：—/)
  })

  it('strips mid-prose blank embeds from synced detail long-form prose', async () => {
    const app = createApp({ fresh: true })
    await request(app)
      .post('/api/consultations/sync')
      .send({
        ...validPayload,
        thread: {
          ...validPayload.thread,
          threadId: 'thread_blank_detail_prose',
          detail: {
            ...validPayload.thread.detail,
            evidence: {
              title: '依据',
              explanation: '依据如下。知识框架：— 再看应期。',
              items: ['用神：应爻'],
            },
            translation: {
              title: '白话',
              text: '白话解释。程序线索：用神：—。先观察。',
            },
            actionLinks: [
              {
                label: '先稳定情绪',
                plainLanguage: '小步验证。议题行动：—。再对齐。',
                action: '先观察。知识框架：— 继续。',
                evidence: '用神：应爻',
              },
            ],
          },
        },
      })

    const detailResponse = await request(app)
      .get('/api/consultations/thread_blank_detail_prose')
      .query({ ownerId: 'anon_demo' })
    expect(detailResponse.body.detail.evidence.explanation).toContain('依据如下')
    expect(detailResponse.body.detail.evidence.explanation).toContain('再看应期')
    expect(detailResponse.body.detail.evidence.explanation).not.toMatch(/知识框架/)
    expect(detailResponse.body.detail.translation.text).toContain('白话解释')
    expect(detailResponse.body.detail.translation.text).not.toMatch(/程序线索|用神：—/)
    expect(detailResponse.body.detail.actionLinks[0].plainLanguage).toContain('小步验证')
    expect(detailResponse.body.detail.actionLinks[0].plainLanguage).not.toMatch(/议题行动：—/)
    expect(detailResponse.body.detail.actionLinks[0].action).toContain('先观察')
    expect(detailResponse.body.detail.actionLinks[0].action).not.toMatch(/知识框架/)
  })

  it('restores consultation records from persisted state on a fresh app instance', async () => {
    const firstApp = createApp({ fresh: true })

    const createResponse = await request(firstApp).post('/api/consultations/sync').send(validPayload)

    expect(createResponse.status).toBe(201)

    const secondApp = createApp({ fresh: true })
    const restoredResponse = await request(secondApp)
      .get('/api/consultations/thread_demo')
      .query({ ownerId: 'anon_demo' })

    expect(restoredResponse.status).toBe(200)
    expect(restoredResponse.body).toMatchObject({
      id: createResponse.body.recordId,
      ownerId: 'anon_demo',
      threadId: 'thread_demo',
      method: 'liuyao',
      category: 'relationship',
      title: '一份感情关系咨询摘要',
      summary: '当前仍有牵连，但不宜急推关系。',
      isUnlocked: true,
      detail: validPayload.thread.detail,
    })

    const persistedState = JSON.parse(fs.readFileSync(shareStatePath, 'utf8'))
    expect(Array.isArray(persistedState.consultationRecords)).toBe(true)
    expect(persistedState.consultationRecords[0].id).toBe(createResponse.body.recordId)
  })

  it('returns list items sorted by updatedAt descending', async () => {
    const app = createApp({ fresh: true })

    await request(app).post('/api/consultations/sync').send(validPayload)
    await request(app).post('/api/consultations/sync').send({
      ...validPayload,
      thread: {
        ...validPayload.thread,
        threadId: 'thread_older',
        title: 'Older',
        summary: 'Older summary',
      },
    })
    await request(app).post('/api/consultations/sync').send({
      ...validPayload,
      thread: {
        ...validPayload.thread,
        threadId: 'thread_demo',
        summary: 'Updated summary',
      },
    })

    const listResponse = await request(app).get('/api/consultations').query({ ownerId: 'anon_demo' })

    expect(listResponse.status).toBe(200)
    expect(listResponse.body.map((record) => record.threadId)).toEqual(['thread_demo', 'thread_older'])
  })

  it('keeps records with the same thread id isolated by owner', async () => {
    const app = createApp({ fresh: true })

    const firstResponse = await request(app).post('/api/consultations/sync').send(validPayload)
    const secondResponse = await request(app)
      .post('/api/consultations/sync')
      .send({
        ...validPayload,
        ownerId: 'anon_second',
        thread: { ...validPayload.thread, summary: 'Second owner summary' },
      })

    expect(firstResponse.status).toBe(201)
    expect(secondResponse.status).toBe(201)

    const firstOwnerRecords = await request(app).get('/api/consultations').query({ ownerId: 'anon_demo' })
    const secondOwnerRecords = await request(app).get('/api/consultations').query({ ownerId: 'anon_second' })

    expect(firstOwnerRecords.body).toHaveLength(1)
    expect(firstOwnerRecords.body[0].summary).toBe(validPayload.thread.summary)
    expect(secondOwnerRecords.body).toHaveLength(1)
    expect(secondOwnerRecords.body[0].summary).toBe('Second owner summary')
  })
})
