const crypto = require('crypto');
const express = require('express');
const postgresAuthStore = require('../db/postgresAuthStore');
const { getPool } = require('../db');
const { createLifeObjectsRouter } = require('./lifeObjects');
const { createTimeEngineRouter } = require('./timeEngine');
const { createRemindersRouter } = require('./reminders');
const { createKnowledgeCatalogRouter } = require('./knowledgeCatalog');
const { createKnowledgeTextImportsRouter } = require('./knowledgeTextImports');
const { createAdvisorRouter } = require('./advisor');
const { createBillingRouter } = require('./billing');
const { createCommunityRouter } = require('./community');
const { createGovernanceRouter } = require('./governance');
const { createEnterpriseRouter } = require('./enterprise');
const { sanitizeBirthProfile } = require('../services/preciseBirthProfile');

const configured = () => process.env.DATA_STORE === 'postgres';
const tokenFrom = (req) => {
  const cookie = req.get('Cookie') || '';
  const item = cookie.split(';').map((value) => value.trim()).find((value) => value.startsWith('yiming_session='));
  return item ? decodeURIComponent(item.slice('yiming_session='.length)) : '';
};
const requireUser = async (req, res) => {
  if (!configured()) { res.status(503).json({ error: '可信数据模式尚未启用' }); return null; }
  const resolved = await postgresAuthStore.resolveSession(tokenFrom(req));
  if (!resolved) { res.status(401).json({ error: '登录状态已失效，请重新登录' }); return null; }
  return resolved.user;
};
const audit = (ownerId, action, metadata = {}) => getPool().query(
  'INSERT INTO audit_events (owner_id, action, created_at, metadata) VALUES ($1,$2,$3,$4::jsonb)',
  [ownerId, action, Date.now(), JSON.stringify(metadata)],
);

function createTrustedDataRouter({ generateText } = {}) {
  const router = express.Router();
  router.get('/account/export', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    const pool = getPool();
    const [profile, memories, lifeObjects, timeSignals, timePreferences, timeFeedback, consultations, snapshots, advisorWorkspaces, advisorReviews, knowledgeTextImports, billingOrders, billingSubscriptions, entitlementGrants, entitlementUsage, billingRefunds, communityTopics, communityReports, communityBlocks, privacyConsents, enterpriseMemberships, enterpriseConsents, enterpriseWorkspaces] = await Promise.all([
      pool.query('SELECT payload, updated_at FROM birth_profiles WHERE owner_id=$1', [user.id]),
      pool.query('SELECT id, payload, created_at, updated_at FROM memory_events WHERE owner_id=$1 ORDER BY updated_at DESC', [user.id]),
      pool.query('SELECT * FROM life_objects WHERE owner_id=$1 ORDER BY updated_at DESC', [user.id]),
      pool.query('SELECT * FROM time_signals WHERE owner_id=$1 ORDER BY updated_at DESC', [user.id]),
      pool.query('SELECT * FROM time_preferences WHERE owner_id=$1', [user.id]),
      pool.query('SELECT * FROM time_signal_feedback WHERE owner_id=$1 ORDER BY created_at DESC', [user.id]),
      pool.query('SELECT * FROM consultation_records WHERE owner_id=$1 ORDER BY updated_at DESC', [user.id]),
      pool.query('SELECT * FROM share_snapshots WHERE owner_id=$1 ORDER BY created_at DESC', [user.id]),
      pool.query('SELECT * FROM advisor_workspaces WHERE owner_id=$1 ORDER BY updated_at DESC', [user.id]),
      pool.query('SELECT * FROM advisor_reviews WHERE owner_id=$1 ORDER BY created_at DESC', [user.id]),
      pool.query('SELECT * FROM knowledge_text_imports WHERE owner_id=$1 ORDER BY updated_at DESC', [user.id]),
      pool.query('SELECT * FROM billing_orders WHERE owner_id=$1 ORDER BY created_at DESC', [user.id]),
      pool.query('SELECT * FROM billing_subscriptions WHERE owner_id=$1 ORDER BY created_at DESC', [user.id]),
      pool.query('SELECT * FROM entitlement_grants WHERE owner_id=$1 ORDER BY created_at DESC', [user.id]),
      pool.query('SELECT * FROM entitlement_usage WHERE owner_id=$1 ORDER BY created_at DESC', [user.id]),
      pool.query('SELECT * FROM billing_refunds WHERE owner_id=$1 ORDER BY created_at DESC', [user.id]),
      pool.query('SELECT * FROM community_topics WHERE owner_id=$1 ORDER BY updated_at DESC', [user.id]),
      pool.query('SELECT * FROM community_reports WHERE reporter_owner_id=$1 ORDER BY created_at DESC', [user.id]),
      pool.query('SELECT * FROM community_blocks WHERE owner_id=$1 ORDER BY created_at DESC', [user.id]),
      pool.query('SELECT purpose,policy_version,status,source,created_at FROM privacy_consents WHERE owner_id=$1 ORDER BY created_at DESC', [user.id]),
      pool.query('SELECT tenant_id,role,status,joined_at,created_at FROM enterprise_memberships WHERE user_id=$1 ORDER BY created_at DESC', [user.id]),
      pool.query('SELECT tenant_id,purpose,policy_version,status,created_at FROM enterprise_consents WHERE user_id=$1 ORDER BY created_at DESC', [user.id]),
      pool.query('SELECT id,tenant_id,title,objective,status,reflection,visibility,created_at,updated_at FROM enterprise_growth_workspaces WHERE owner_user_id=$1 ORDER BY updated_at DESC', [user.id]),
    ]);
    await audit(user.id, 'account.export');
    res.json({ exportedAt: Date.now(), user: { id: user.id, email: user.email }, birthProfile: profile.rows[0] || null, memoryEvents: memories.rows, lifeObjects: lifeObjects.rows, timeSignals: timeSignals.rows, timePreferences: timePreferences.rows[0] || null, timeSignalFeedback: timeFeedback.rows, consultations: consultations.rows, shareSnapshots: snapshots.rows, advisorWorkspaces: advisorWorkspaces.rows, advisorReviews: advisorReviews.rows, knowledgeTextImports: knowledgeTextImports.rows, billingOrders: billingOrders.rows, billingSubscriptions: billingSubscriptions.rows, entitlementGrants: entitlementGrants.rows, entitlementUsage: entitlementUsage.rows, billingRefunds: billingRefunds.rows, communityTopics: communityTopics.rows, communityReports: communityReports.rows, communityBlocks: communityBlocks.rows, privacyConsents: privacyConsents.rows, enterpriseMemberships: enterpriseMemberships.rows, enterpriseConsents: enterpriseConsents.rows, enterpriseWorkspaces: enterpriseWorkspaces.rows });
  } catch (error) { next(error); } });
  router.delete('/account', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    const client = await getPool().connect();
    try { await client.query('BEGIN'); await client.query('DELETE FROM birth_profiles WHERE owner_id=$1', [user.id]); await client.query('DELETE FROM memory_events WHERE owner_id=$1', [user.id]); await client.query('DELETE FROM life_objects WHERE owner_id=$1', [user.id]); await client.query('DELETE FROM time_signal_feedback WHERE owner_id=$1', [user.id]); await client.query('DELETE FROM time_preferences WHERE owner_id=$1', [user.id]); await client.query('DELETE FROM time_signals WHERE owner_id=$1', [user.id]); await client.query('DELETE FROM advisor_workspaces WHERE owner_id=$1', [user.id]); await client.query('DELETE FROM consultation_records WHERE owner_id=$1', [user.id]); await client.query('DELETE FROM share_snapshots WHERE owner_id=$1', [user.id]); await client.query('DELETE FROM community_topics WHERE owner_id=$1', [user.id]); await client.query('DELETE FROM community_reports WHERE reporter_owner_id=$1', [user.id]); await client.query('DELETE FROM community_blocks WHERE owner_id=$1', [user.id]); await client.query('INSERT INTO audit_events (owner_id, action, created_at) VALUES ($1,$2,$3)', [user.id, 'account.delete', Date.now()]); await client.query('DELETE FROM users WHERE id=$1', [user.id]); await client.query('COMMIT'); res.status(204).end(); } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
  } catch (error) { next(error); } });
  router.get('/birth-profile', async (req, res, next) => { try { const user = await requireUser(req, res); if (!user) return; const result = await getPool().query('SELECT payload, updated_at FROM birth_profiles WHERE owner_id=$1', [user.id]); res.json(result.rows[0] || null); } catch (error) { next(error); } });
  router.put('/birth-profile', async (req, res, next) => { try { const user = await requireUser(req, res); if (!user) return; let profile; try { profile = sanitizeBirthProfile(req.body); } catch (error) { return res.status(400).json({ error: error.message }); } const now = Date.now(); await getPool().query('INSERT INTO birth_profiles (owner_id,payload,updated_at) VALUES ($1,$2::jsonb,$3) ON CONFLICT (owner_id) DO UPDATE SET payload=EXCLUDED.payload, updated_at=EXCLUDED.updated_at', [user.id, JSON.stringify(profile), now]); await audit(user.id, 'birth_profile.upsert', { precise: Boolean(profile.preciseBirth), timezoneId: profile.preciseBirth?.timezoneId }); res.json({ payload: profile, updated_at: now }); } catch (error) { next(error); } });
  router.get('/memory-events', async (req, res, next) => { try { const user = await requireUser(req, res); if (!user) return; const result = await getPool().query('SELECT id,payload,created_at,updated_at FROM memory_events WHERE owner_id=$1 ORDER BY updated_at DESC', [user.id]); res.json(result.rows); } catch (error) { next(error); } });
  router.post('/memory-events', async (req, res, next) => { try { const user = await requireUser(req, res); if (!user) return; if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) return res.status(400).json({ error: '记忆事件格式不正确' }); const now = Date.now(); const requestedId = typeof req.body.id === 'string' && /^[A-Za-z0-9_-]{3,160}$/.test(req.body.id) ? req.body.id : null; const id = requestedId || `memory_${crypto.randomBytes(12).toString('hex')}`; await getPool().query('INSERT INTO memory_events (id,owner_id,payload,created_at,updated_at) VALUES ($1,$2,$3::jsonb,$4,$5) ON CONFLICT (id) DO UPDATE SET payload=EXCLUDED.payload, updated_at=EXCLUDED.updated_at WHERE memory_events.owner_id=EXCLUDED.owner_id', [id, user.id, JSON.stringify({ ...req.body, id }), Number(req.body.createdAt) || now, now]); await audit(user.id, requestedId ? 'memory_event.upsert' : 'memory_event.create', { id }); res.status(requestedId ? 200 : 201).json({ id, payload: { ...req.body, id }, created_at: Number(req.body.createdAt) || now, updated_at: now }); } catch (error) { next(error); } });
  router.delete('/memory-events/:id', async (req, res, next) => { try { const user = await requireUser(req, res); if (!user) return; const result = await getPool().query('DELETE FROM memory_events WHERE id=$1 AND owner_id=$2', [req.params.id, user.id]); if (!result.rowCount) return res.status(404).json({ error: '记忆事件不存在' }); await audit(user.id, 'memory_event.delete', { id: req.params.id }); res.status(204).end(); } catch (error) { next(error); } });
  router.use(createLifeObjectsRouter({ requireUser, audit }));
  router.use(createTimeEngineRouter({ requireUser, audit }));
  router.use(createRemindersRouter({ requireUser, audit }));
  router.use(createKnowledgeCatalogRouter({ requireUser }));
  router.use(createKnowledgeTextImportsRouter({ requireUser, audit, generateText }));
  router.use(createAdvisorRouter({ requireUser, audit }));
  router.use(createBillingRouter({ requireUser, audit }));
  router.use(createCommunityRouter({ requireUser, audit }));
  router.use(createGovernanceRouter({ requireUser, audit }));
  router.use(createEnterpriseRouter({ requireUser }));
  return router;
}
module.exports = { createTrustedDataRouter };
