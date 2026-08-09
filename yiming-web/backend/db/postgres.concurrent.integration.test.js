import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const enabled = Boolean(process.env.POSTGRES_TEST_URL)

describe.skipIf(!enabled)('PostgreSQL concurrent record writes', () => {
  it('preserves the newer unlocked version across independent store instances', async () => {
    const previousUrl = process.env.DATABASE_URL
    process.env.DATABASE_URL = process.env.POSTGRES_TEST_URL
    const { getPool, closeDatabase } = require('./index')
    const { upsertConsultationRecord, getConsultationRecord } = require('./postgresConsultationStore')
    const id = `concurrent_${Date.now()}_${Math.random().toString(16).slice(2)}`
    const base = { ownerId: id, threadId: id, method: 'bazi', category: 'career', title: 'new', summary: 'new', detail: { source: 'test' }, createdAt: Date.now() }
    try {
      await Promise.all([
        upsertConsultationRecord({ ...base, id: `${id}_old`, isUnlocked: false, updatedAt: 1000 }),
        upsertConsultationRecord({ ...base, id: `${id}_new`, isUnlocked: true, title: 'newer unlocked', updatedAt: 2000 }),
      ])
      const record = await getConsultationRecord(id, id)
      expect(record).toMatchObject({ title: 'newer unlocked', isUnlocked: true, updatedAt: 2000 })
      await getPool().query('DELETE FROM consultation_records WHERE owner_id=$1', [id])
    } finally {
      await closeDatabase()
      if (previousUrl === undefined) delete process.env.DATABASE_URL
      else process.env.DATABASE_URL = previousUrl
    }
  })
})
