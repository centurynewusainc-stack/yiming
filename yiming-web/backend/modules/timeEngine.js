const crypto = require('crypto');
const express = require('express');
const { getPool } = require('../db');
const { normalizeTimeSignal } = require('../services/timeEngine/signalProtocol');

const signalId = (ownerId, sourceHash) => `time_${crypto.createHash('sha256').update(`${ownerId}:${sourceHash}`).digest('hex').slice(0, 24)}`;
const toPublic = (row) => ({
  id: row.id,
  window: row.time_window,
  signalType: row.signal_type,
  title: row.title,
  summary: row.summary,
  startsAt: Number(row.starts_at),
  endsAt: Number(row.ends_at),
  evidence: row.evidence,
  generatedAt: Number(row.generated_at),
  policyVersion: row.policy_version,
  sourceHash: row.source_hash,
  status: row.status,
  updatedAt: Number(row.updated_at),
});

function createTimeEngineRouter({ requireUser, audit }) {
  const router = express.Router();

  router.get('/time-signals', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    const now = Date.now();
    await getPool().query("UPDATE time_signals SET status='invalidated', updated_at=$2 WHERE owner_id=$1 AND status='active' AND ends_at <= $2", [user.id, now]);
    const result = await getPool().query("SELECT * FROM time_signals WHERE owner_id=$1 AND status='active' AND starts_at <= $2 AND ends_at > $2 ORDER BY starts_at, generated_at DESC", [user.id, now]);
    res.json(result.rows.map(toPublic));
  } catch (error) { next(error); } });

  router.put('/time-signals/reconcile', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    const raw = req.body && Array.isArray(req.body.signals) ? req.body.signals : null;
    if (!raw || raw.length > 30) return res.status(400).json({ error: '阶段信号应为不超过 30 条的数组' });
    const signals = raw.map(normalizeTimeSignal);
    if (signals.some((item) => !item)) return res.status(400).json({ error: '阶段信号协议不正确' });
    const normalized = signals.filter(Boolean);
    const policyVersions = new Set(normalized.map((item) => item.policyVersion));
    if (policyVersions.size > 1) return res.status(400).json({ error: '单次重算只能使用一个政策版本' });
    const now = Date.now();
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      if (normalized.length === 0) {
        await client.query("UPDATE time_signals SET status='invalidated', updated_at=$2 WHERE owner_id=$1 AND status='active'", [user.id, now]);
      } else {
        const policyVersion = normalized[0].policyVersion;
        const hashes = normalized.map((item) => item.sourceHash);
        await client.query("UPDATE time_signals SET status='invalidated', updated_at=$3 WHERE owner_id=$1 AND policy_version=$2 AND status='active' AND NOT (source_hash = ANY($4::text[]))", [user.id, policyVersion, now, hashes]);
        for (const item of normalized) {
          const id = signalId(user.id, item.sourceHash);
          await client.query(
            `INSERT INTO time_signals (id,owner_id,time_window,signal_type,title,summary,starts_at,ends_at,evidence,generated_at,policy_version,source_hash,status,updated_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12,'active',$10)
             ON CONFLICT (owner_id,source_hash) DO UPDATE SET time_window=EXCLUDED.time_window,signal_type=EXCLUDED.signal_type,title=EXCLUDED.title,summary=EXCLUDED.summary,starts_at=EXCLUDED.starts_at,ends_at=EXCLUDED.ends_at,evidence=EXCLUDED.evidence,generated_at=EXCLUDED.generated_at,policy_version=EXCLUDED.policy_version,status='active',updated_at=EXCLUDED.updated_at`,
            [id, user.id, item.window, item.signalType, item.title, item.summary, item.startsAt, item.endsAt, JSON.stringify(item.evidence), now, item.policyVersion, item.sourceHash],
          );
        }
      }
      await client.query('COMMIT');
    } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
    await audit(user.id, 'time_signals.reconcile', { count: normalized.length, policyVersion: normalized[0]?.policyVersion ?? null });
    const result = await getPool().query("SELECT * FROM time_signals WHERE owner_id=$1 AND status='active' AND starts_at <= $2 AND ends_at > $2 ORDER BY starts_at, generated_at DESC", [user.id, now]);
    res.json(result.rows.map(toPublic));
  } catch (error) { next(error); } });

  router.post('/time-signals/:id/dismiss', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    const result = await getPool().query("UPDATE time_signals SET status='dismissed', updated_at=$3 WHERE id=$1 AND owner_id=$2 RETURNING *", [req.params.id, user.id, Date.now()]);
    if (!result.rowCount) return res.status(404).json({ error: '阶段信号不存在' });
    await audit(user.id, 'time_signal.dismiss', { id: req.params.id });
    res.json(toPublic(result.rows[0]));
  } catch (error) { next(error); } });

  return router;
}

module.exports = { createTimeEngineRouter, signalId, toPublic };
