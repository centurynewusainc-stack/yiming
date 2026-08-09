const crypto = require('crypto');
const express = require('express');
const { getPool } = require('../db');

const KINDS = new Set(['event', 'decision', 'goal', 'outcome', 'reflection']);
const STATUSES = new Set(['active', 'completed', 'archived']);
const SOURCES = new Set(['user', 'consultation', 'import']);
const SENSITIVITIES = new Set(['standard', 'sensitive']);
const CATEGORIES = new Set(['relationship', 'career', 'wealth', 'family', 'fortune', 'dream']);
const readText = (value, max = 4000) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const readTime = (value) => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : null;

const normalizeLifeObject = (body, id, now) => {
  const kind = KINDS.has(body.kind) ? body.kind : null;
  const title = readText(body.title, 160);
  if (!kind || !title) return null;
  const validFrom = readTime(body.validFrom);
  const validUntil = readTime(body.validUntil);
  if (validFrom && validUntil && validUntil < validFrom) return null;
  return {
    id,
    kind,
    category: CATEGORIES.has(body.category) ? body.category : null,
    title,
    detail: readText(body.detail),
    status: STATUSES.has(body.status) ? body.status : 'active',
    source: SOURCES.has(body.source) ? body.source : 'user',
    sourceRef: readText(body.sourceRef, 180) || null,
    sensitivity: SENSITIVITIES.has(body.sensitivity) ? body.sensitivity : 'standard',
    userConfirmed: body.userConfirmed !== false,
    allowContext: body.allowContext === true,
    occurredAt: readTime(body.occurredAt),
    validFrom,
    validUntil,
    createdAt: readTime(body.createdAt) || now,
    updatedAt: now,
  };
};

const toPublic = (row) => ({
  id: row.id,
  kind: row.kind,
  ...(row.category ? { category: row.category } : {}),
  title: row.title,
  detail: row.detail,
  status: row.status,
  source: row.source,
  ...(row.source_ref ? { sourceRef: row.source_ref } : {}),
  sensitivity: row.sensitivity,
  userConfirmed: row.user_confirmed,
  allowContext: row.allow_context,
  ...(row.occurred_at ? { occurredAt: Number(row.occurred_at) } : {}),
  ...(row.valid_from ? { validFrom: Number(row.valid_from) } : {}),
  ...(row.valid_until ? { validUntil: Number(row.valid_until) } : {}),
  createdAt: Number(row.created_at),
  updatedAt: Number(row.updated_at),
});

function createLifeObjectsRouter({ requireUser, audit }) {
  const router = express.Router();

  router.get('/life-objects', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    const result = await getPool().query('SELECT * FROM life_objects WHERE owner_id=$1 ORDER BY updated_at DESC LIMIT 500', [user.id]);
    res.json(result.rows.map(toPublic));
  } catch (error) { next(error); } });

  router.put('/life-objects/:id', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) return res.status(400).json({ error: '人生对象格式不正确' });
    const requestedId = /^[A-Za-z0-9_-]{3,160}$/.test(req.params.id) ? req.params.id : `life_${crypto.randomBytes(12).toString('hex')}`;
    const item = normalizeLifeObject(req.body, requestedId, Date.now());
    if (!item) return res.status(400).json({ error: '类型和标题为必填项' });
    const values = [item.id, user.id, item.kind, item.category, item.title, item.detail, item.status, item.source, item.sourceRef, item.sensitivity, item.userConfirmed, item.allowContext, item.occurredAt, item.validFrom, item.validUntil, item.createdAt, item.updatedAt];
    const result = await getPool().query(
      `INSERT INTO life_objects (id,owner_id,kind,category,title,detail,status,source,source_ref,sensitivity,user_confirmed,allow_context,occurred_at,valid_from,valid_until,created_at,updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
       ON CONFLICT (id) DO UPDATE SET kind=EXCLUDED.kind,category=EXCLUDED.category,title=EXCLUDED.title,detail=EXCLUDED.detail,status=EXCLUDED.status,source=EXCLUDED.source,source_ref=EXCLUDED.source_ref,sensitivity=EXCLUDED.sensitivity,user_confirmed=EXCLUDED.user_confirmed,allow_context=EXCLUDED.allow_context,occurred_at=EXCLUDED.occurred_at,valid_from=EXCLUDED.valid_from,valid_until=EXCLUDED.valid_until,updated_at=EXCLUDED.updated_at
       WHERE life_objects.owner_id=EXCLUDED.owner_id
       RETURNING *`,
      values,
    );
    if (!result.rowCount) return res.status(409).json({ error: '人生对象 ID 已被占用' });
    await audit(user.id, 'life_object.upsert', { id: item.id, kind: item.kind, allowContext: item.allowContext });
    res.json(toPublic(result.rows[0]));
  } catch (error) { next(error); } });

  router.delete('/life-objects/:id', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    const result = await getPool().query('DELETE FROM life_objects WHERE id=$1 AND owner_id=$2', [req.params.id, user.id]);
    if (!result.rowCount) return res.status(404).json({ error: '人生对象不存在' });
    await audit(user.id, 'life_object.delete', { id: req.params.id });
    res.status(204).end();
  } catch (error) { next(error); } });

  return router;
}

module.exports = { createLifeObjectsRouter, normalizeLifeObject, toPublic };
