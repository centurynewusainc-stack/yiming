const crypto = require('crypto');
const express = require('express');
const { getPool } = require('../db');

const FREQUENCIES = new Set(['off', 'stage', 'weekly', 'daily']);
const FEEDBACK_ACTIONS = new Set(['opened', 'snoozed', 'completed', 'helpful', 'not_helpful']);
const defaults = () => ({
  frequency: 'weekly',
  notificationsEnabled: false,
  quietStart: 22,
  quietEnd: 8,
  timezone: 'Asia/Shanghai',
});
const toPublic = (row) => row ? ({
  frequency: row.frequency,
  notificationsEnabled: row.notifications_enabled,
  quietStart: Number(row.quiet_start),
  quietEnd: Number(row.quiet_end),
  timezone: row.timezone,
  updatedAt: Number(row.updated_at),
}) : defaults();

function createRemindersRouter({ requireUser, audit }) {
  const router = express.Router();

  router.get('/time-preferences', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    const result = await getPool().query('SELECT * FROM time_preferences WHERE owner_id=$1', [user.id]);
    res.json(toPublic(result.rows[0]));
  } catch (error) { next(error); } });

  router.put('/time-preferences', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const frequency = FREQUENCIES.has(body.frequency) ? body.frequency : null;
    const quietStart = Number(body.quietStart);
    const quietEnd = Number(body.quietEnd);
    if (!frequency || !Number.isInteger(quietStart) || quietStart < 0 || quietStart > 23 || !Number.isInteger(quietEnd) || quietEnd < 0 || quietEnd > 23) {
      return res.status(400).json({ error: '提醒偏好格式不正确' });
    }
    const notificationsEnabled = body.notificationsEnabled === true && frequency !== 'off';
    const now = Date.now();
    const result = await getPool().query(
      `INSERT INTO time_preferences (owner_id,frequency,notifications_enabled,quiet_start,quiet_end,timezone,updated_at)
       VALUES ($1,$2,$3,$4,$5,'Asia/Shanghai',$6)
       ON CONFLICT (owner_id) DO UPDATE SET frequency=EXCLUDED.frequency,notifications_enabled=EXCLUDED.notifications_enabled,quiet_start=EXCLUDED.quiet_start,quiet_end=EXCLUDED.quiet_end,timezone=EXCLUDED.timezone,updated_at=EXCLUDED.updated_at RETURNING *`,
      [user.id, frequency, notificationsEnabled, quietStart, quietEnd, now],
    );
    await audit(user.id, 'time_preferences.update', { frequency, notificationsEnabled });
    res.json(toPublic(result.rows[0]));
  } catch (error) { next(error); } });

  router.post('/time-signal-feedback', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    const action = FEEDBACK_ACTIONS.has(req.body?.action) ? req.body.action : null;
    const signalId = typeof req.body?.signalId === 'string' && req.body.signalId.length <= 180 ? req.body.signalId : null;
    if (!action) return res.status(400).json({ error: '反馈动作不正确' });
    if (signalId) {
      const owned = await getPool().query('SELECT 1 FROM time_signals WHERE id=$1 AND owner_id=$2', [signalId, user.id]);
      if (!owned.rowCount) return res.status(404).json({ error: '阶段信号不存在' });
    }
    const id = `feedback_${crypto.randomBytes(12).toString('hex')}`;
    const createdAt = Date.now();
    await getPool().query('INSERT INTO time_signal_feedback (id,owner_id,signal_id,action,created_at) VALUES ($1,$2,$3,$4,$5)', [id, user.id, signalId, action, createdAt]);
    res.status(201).json({ id, signalId, action, createdAt });
  } catch (error) { next(error); } });

  return router;
}

module.exports = { createRemindersRouter, defaults, toPublic };
