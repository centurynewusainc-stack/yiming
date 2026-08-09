const crypto = require('crypto');
const express = require('express');
const { getPool } = require('../db');
const { runtimeSnapshot } = require('../observability/runtime');

const PURPOSES = new Set(['essential_service', 'personalization', 'notifications', 'community', 'analytics']);
const adminEmails = () => new Set(String(process.env.OPERATIONS_ADMIN_EMAILS || '').split(',').map((item) => item.trim().toLowerCase()).filter(Boolean));
const isAdmin = (user) => adminEmails().has(String(user.email || '').toLowerCase());
const makeId = (prefix) => `${prefix}_${crypto.randomBytes(12).toString('hex')}`;
const clean = (value, max = 200) => typeof value === 'string' ? value.trim().slice(0, max) : '';

function createGovernanceRouter({ requireUser, audit }) {
  const router = express.Router();
  const requireAdmin = async (req, res) => {
    const user = await requireUser(req, res); if (!user) return null;
    if (!isAdmin(user)) { res.status(403).json({ error: '需要运营治理权限' }); return null; }
    return user;
  };

  router.get('/privacy/consents', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    const result = await getPool().query('SELECT purpose,policy_version,status,source,created_at FROM privacy_consents WHERE owner_id=$1 ORDER BY created_at DESC', [user.id]);
    res.json(result.rows);
  } catch (error) { next(error); } });

  router.post('/privacy/consents', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    const purpose = PURPOSES.has(req.body?.purpose) ? req.body.purpose : null;
    const status = req.body?.status === 'granted' || req.body?.status === 'withdrawn' ? req.body.status : null;
    const policyVersion = clean(req.body?.policyVersion, 80);
    if (!purpose || !status || !policyVersion) return res.status(400).json({ error: '同意记录格式不正确' });
    if (purpose === 'essential_service' && status === 'withdrawn') return res.status(409).json({ error: '基础服务处理只能通过删除账号终止' });
    const now = Date.now();
    await getPool().query('INSERT INTO privacy_consents (id,owner_id,purpose,policy_version,status,source,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (owner_id,purpose,policy_version,status) DO NOTHING', [makeId('consent'), user.id, purpose, policyVersion, status, 'web', now]);
    await audit(user.id, `privacy.consent.${status}`, { purpose, policyVersion });
    res.status(201).json({ purpose, policyVersion, status, createdAt: now });
  } catch (error) { next(error); } });

  router.get('/admin/operations/overview', async (req, res, next) => { try {
    const user = await requireAdmin(req, res); if (!user) return;
    const [incidents, orchestrator, billing, community, artifacts] = await Promise.all([
      getPool().query(`SELECT status,severity,COUNT(*)::int count FROM operational_incidents GROUP BY status,severity`),
      getPool().query(`SELECT status,COUNT(*)::int count,COALESCE(SUM(estimated_cost_micros),0)::text cost_micros FROM orchestrator_runs WHERE created_at>$1 GROUP BY status`, [Date.now() - 86_400_000]),
      getPool().query(`SELECT status,COUNT(*)::int count FROM billing_orders WHERE created_at>$1 GROUP BY status`, [Date.now() - 86_400_000]),
      getPool().query(`SELECT status,COUNT(*)::int count FROM community_topics GROUP BY status`),
      getPool().query(`SELECT artifact_type,status,COUNT(*)::int count FROM governance_artifacts GROUP BY artifact_type,status`),
    ]);
    await audit(user.id, 'operations.overview.read');
    res.json({ generatedAt: Date.now(), runtime: runtimeSnapshot(), incidents: incidents.rows, orchestrator24h: orchestrator.rows, billing24h: billing.rows, community: community.rows, artifacts: artifacts.rows });
  } catch (error) { next(error); } });

  router.get('/admin/operations/incidents', async (req, res, next) => { try {
    const user = await requireAdmin(req, res); if (!user) return;
    const result = await getPool().query('SELECT * FROM operational_incidents ORDER BY last_seen_at DESC LIMIT 200');
    res.json(result.rows);
  } catch (error) { next(error); } });

  router.patch('/admin/operations/incidents/:incidentId', async (req, res, next) => { try {
    const user = await requireAdmin(req, res); if (!user) return;
    const status = ['open', 'investigating', 'mitigated', 'resolved'].includes(req.body?.status) ? req.body.status : null;
    if (!status) return res.status(400).json({ error: '事件状态无效' });
    const result = await getPool().query('UPDATE operational_incidents SET status=$1,resolution_note=$2,resolved_by=CASE WHEN $1=$3 THEN $4 ELSE resolved_by END WHERE id=$5 RETURNING *', [status, clean(req.body?.resolutionNote, 1000) || null, 'resolved', user.id, req.params.incidentId]);
    if (!result.rowCount) return res.status(404).json({ error: '事件不存在' });
    await audit(user.id, 'operations.incident.update', { incidentId: req.params.incidentId, status });
    res.json(result.rows[0]);
  } catch (error) { next(error); } });

  router.get('/admin/operations/audit', async (req, res, next) => { try {
    const user = await requireAdmin(req, res); if (!user) return;
    const action = clean(req.query.action, 120);
    const result = action
      ? await getPool().query('SELECT id,owner_id,action,created_at,metadata FROM audit_events WHERE action=$1 ORDER BY created_at DESC LIMIT 200', [action])
      : await getPool().query('SELECT id,owner_id,action,created_at,metadata FROM audit_events ORDER BY created_at DESC LIMIT 200');
    await audit(user.id, 'operations.audit.read', { filtered: Boolean(action) });
    res.json(result.rows);
  } catch (error) { next(error); } });

  router.get('/admin/operations/artifacts', async (req, res, next) => { try {
    const user = await requireAdmin(req, res); if (!user) return;
    const result = await getPool().query('SELECT * FROM governance_artifacts ORDER BY created_at DESC LIMIT 300');
    res.json(result.rows);
  } catch (error) { next(error); } });

  router.post('/admin/operations/artifacts', async (req, res, next) => { try {
    const user = await requireAdmin(req, res); if (!user) return;
    const artifactType = ['release', 'model', 'prompt', 'method_policy', 'knowledge_build', 'feature_flag'].includes(req.body?.artifactType) ? req.body.artifactType : null;
    const name = clean(req.body?.name, 120); const version = clean(req.body?.version, 120);
    if (!artifactType || !name || !version) return res.status(400).json({ error: '治理制品格式不正确' });
    const now = Date.now();
    const result = await getPool().query(`INSERT INTO governance_artifacts (id,artifact_type,name,version,status,checksum,metadata,created_by,created_at) VALUES ($1,$2,$3,$4,'draft',$5,$6::jsonb,$7,$8) RETURNING *`, [makeId('artifact'), artifactType, name, version, clean(req.body?.checksum, 128) || null, JSON.stringify(req.body?.metadata && typeof req.body.metadata === 'object' ? req.body.metadata : {}), user.id, now]);
    await audit(user.id, 'operations.artifact.create', { artifactType, name, version });
    res.status(201).json(result.rows[0]);
  } catch (error) { next(error); } });

  router.patch('/admin/operations/artifacts/:artifactId/status', async (req, res, next) => { try {
    const user = await requireAdmin(req, res); if (!user) return;
    const status = ['draft', 'candidate', 'active', 'rolled_back', 'retired'].includes(req.body?.status) ? req.body.status : null;
    if (!status) return res.status(400).json({ error: '制品状态无效' });
    const client = await getPool().connect(); let row;
    try {
      await client.query('BEGIN');
      const current = await client.query('SELECT * FROM governance_artifacts WHERE id=$1 FOR UPDATE', [req.params.artifactId]);
      if (!current.rowCount) { await client.query('ROLLBACK'); return res.status(404).json({ error: '治理制品不存在' }); }
      if (status === 'active') {
        await client.query(`UPDATE governance_artifacts SET status='rolled_back' WHERE artifact_type=$1 AND name=$2 AND status='active' AND id<>$3`, [current.rows[0].artifact_type, current.rows[0].name, req.params.artifactId]);
      }
      row = (await client.query(`UPDATE governance_artifacts SET status=$1,rollback_target_id=$2,activated_at=CASE WHEN $1='active' THEN $3 ELSE activated_at END WHERE id=$4 RETURNING *`, [status, clean(req.body?.rollbackTargetId, 160) || null, Date.now(), req.params.artifactId])).rows[0];
      await client.query('COMMIT');
    } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
    await audit(user.id, 'operations.artifact.status', { artifactId: req.params.artifactId, status });
    res.json(row);
  } catch (error) { next(error); } });

  router.get('/admin/operations/retention', async (req, res, next) => { try {
    const user = await requireAdmin(req, res); if (!user) return;
    const result = await getPool().query('SELECT * FROM data_retention_policies ORDER BY data_class');
    res.json(result.rows);
  } catch (error) { next(error); } });

  router.put('/admin/operations/retention/:dataClass', async (req, res, next) => { try {
    const user = await requireAdmin(req, res); if (!user) return;
    const dataClass = clean(req.params.dataClass, 100); const policyVersion = clean(req.body?.policyVersion, 80); const legalBasis = clean(req.body?.legalBasis, 300);
    const deletionMode = ['delete', 'anonymize', 'retain_legal'].includes(req.body?.deletionMode) ? req.body.deletionMode : null;
    const retentionDays = req.body?.retentionDays == null ? null : Number(req.body.retentionDays);
    if (!dataClass || !policyVersion || !legalBasis || !deletionMode || (retentionDays !== null && (!Number.isInteger(retentionDays) || retentionDays < 1))) return res.status(400).json({ error: '保留策略格式不正确' });
    const result = await getPool().query('INSERT INTO data_retention_policies (data_class,retention_days,deletion_mode,legal_basis,policy_version,updated_by,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (data_class) DO UPDATE SET retention_days=EXCLUDED.retention_days,deletion_mode=EXCLUDED.deletion_mode,legal_basis=EXCLUDED.legal_basis,policy_version=EXCLUDED.policy_version,updated_by=EXCLUDED.updated_by,updated_at=EXCLUDED.updated_at RETURNING *', [dataClass, retentionDays, deletionMode, legalBasis, policyVersion, user.id, Date.now()]);
    await audit(user.id, 'operations.retention.update', { dataClass, policyVersion });
    res.json(result.rows[0]);
  } catch (error) { next(error); } });

  return router;
}

module.exports = { createGovernanceRouter };
