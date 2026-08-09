const crypto = require('crypto');
const express = require('express');
const { getPool, isPostgresConfigured } = require('../db');
const postgresAuthStore = require('../db/postgresAuthStore');
const { retrieveKnowledge } = require('../services/retrieval/hybridRetriever');

const METHODS = new Set(['bazi', 'liuyao', 'qimen', 'zhougong', 'palmistry', 'ziwei', 'astrology', 'human-design']);
const CONTENT_LAYERS = new Set(['original', 'translation', 'modern-explanation']);
const REVIEW_STATUSES = new Set(['draft', 'reviewed', 'rejected']);
const stringList = (value, { allowed, max = 10, length = 120 } = {}) => Array.isArray(value)
  ? [...new Set(value.filter((item) => typeof item === 'string').map((item) => item.trim()).filter((item) => item && (!allowed || allowed.has(item))).slice(0, max).map((item) => item.slice(0, length)))]
  : [];
const tokenFrom = (req) => {
  const cookie = req.get('Cookie') || '';
  const item = cookie.split(';').map((value) => value.trim()).find((value) => value.startsWith('yiming_session='));
  return item ? decodeURIComponent(item.slice('yiming_session='.length)) : '';
};
const resolveOwnerId = async (req) => {
  if (process.env.DATA_STORE !== 'postgres' || !isPostgresConfigured()) return null;
  const resolved = await postgresAuthStore.resolveSession(tokenFrom(req));
  return resolved?.user?.id || null;
};
const persistTrace = async ({ runId, ownerId, query, method, mode, results, usageLocation, latencyMs, now }) => {
  if (!isPostgresConfigured()) return;
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query('INSERT INTO knowledge_retrieval_runs (id,owner_id,query_hash,method,mode,result_refs,latency_ms,created_at) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8)', [runId, ownerId, crypto.createHash('sha256').update(query).digest('hex'), method, mode, JSON.stringify(results.map(({ chunkId, topicId, version, score, reasons }) => ({ chunkId, topicId, version, score, reasons }))), latencyMs, now]);
    for (const result of results) {
      await client.query('INSERT INTO knowledge_citations (id,retrieval_run_id,chunk_id,version,usage_location,score,reason,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [`citation_${crypto.randomBytes(12).toString('hex')}`, runId, result.chunkId, result.version, usageLocation, result.score, result.reasons.join('；'), now]);
    }
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
};

function createKnowledgeRetrievalRouter() {
  const router = express.Router();
  router.post('/knowledge/retrieve', async (req, res, next) => { try {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 500) : '';
    const method = METHODS.has(req.body?.method) ? req.body.method : null;
    const programSignals = Array.isArray(req.body?.programSignals) ? req.body.programSignals.filter((item) => typeof item === 'string').slice(0, 5).map((item) => item.slice(0, 180)) : [];
    const filters = {
      editionIds: stringList(req.body?.filters?.editionIds),
      contentLayers: stringList(req.body?.filters?.contentLayers, { allowed: CONTENT_LAYERS, max: 3, length: 40 }),
      reviewStatuses: stringList(req.body?.filters?.reviewStatuses, { allowed: REVIEW_STATUSES, max: 3, length: 40 }),
    };
    const limit = Math.min(8, Math.max(1, Number(req.body?.limit) || 5));
    const usageLocation = ['retrieval-candidate', 'report-prompt-context', 'follow-up-context'].includes(req.body?.usageLocation) ? req.body.usageLocation : 'retrieval-candidate';
    if (!query || !method) return res.status(400).json({ error: '检索问题与方法为必填项' });
    const started = Date.now();
    const retrieved = await retrieveKnowledge({ query, method, programSignals, limit, filters });
    const now = Date.now();
    const runId = `retrieval_${crypto.randomBytes(12).toString('hex')}`;
    const ownerId = await resolveOwnerId(req);
    void persistTrace({ runId, ownerId, query, method, mode: retrieved.mode, results: retrieved.results, usageLocation, latencyMs: now - started, now }).catch((error) => console.warn('知识检索轨迹未持久化:', error.message));
    res.json({ runId, ...retrieved, usageLocation, filters, results: retrieved.results });
  } catch (error) { next(error); } });
  return router;
}

module.exports = { createKnowledgeRetrievalRouter, persistTrace };
