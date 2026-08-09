const crypto = require('crypto');
const express = require('express');
const { getPool } = require('../db');

const enabled = () => process.env.ENTERPRISE_ENABLED === '1' && process.env.ENTERPRISE_COMPLIANCE_APPROVED === '1';
const aggregateEnabled = () => enabled() && process.env.ENTERPRISE_AGGREGATE_INSIGHTS_ENABLED === '1';
const makeId = (prefix) => `${prefix}_${crypto.randomBytes(12).toString('hex')}`;
const clean = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const gate = (res) => { if (enabled()) return true; res.status(409).json({ error: '企业版尚未通过独立合规与发布门禁', code: 'ENTERPRISE_CLOSED' }); return false; };
const tenantAudit = (tenantId, actorUserId, action, subjectType, subjectId, metadata = {}) => getPool().query('INSERT INTO enterprise_audit_events (tenant_id,actor_user_id,action,subject_type,subject_id,metadata,created_at) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7)', [tenantId, actorUserId, action, subjectType, subjectId, JSON.stringify(metadata), Date.now()]);

function createEnterpriseRouter({ requireUser }) {
  const router = express.Router();
  const membership = async (tenantId, userId) => (await getPool().query(`SELECT m.*,t.status tenant_status FROM enterprise_memberships m JOIN enterprise_tenants t ON t.id=m.tenant_id WHERE m.tenant_id=$1 AND m.user_id=$2 AND m.status='active'`, [tenantId, userId])).rows[0] || null;
  const consented = async (tenantId, userId, purpose) => {
    const result = await getPool().query('SELECT status FROM enterprise_consents WHERE tenant_id=$1 AND user_id=$2 AND purpose=$3 ORDER BY created_at DESC LIMIT 1', [tenantId, userId, purpose]);
    return result.rows[0]?.status === 'granted';
  };

  router.get('/enterprise/status', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    res.json({ enabled: enabled(), complianceApproved: process.env.ENTERPRISE_COMPLIANCE_APPROVED === '1', aggregateInsightsEnabled: aggregateEnabled(), policyVersion: 'enterprise-ethics-v1' });
  } catch (error) { next(error); } });

  router.get('/enterprise/tenants', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return; if (!gate(res)) return;
    const result = await getPool().query(`SELECT t.id,t.name,t.region,t.status,t.policy_version,m.role,m.status membership_status FROM enterprise_memberships m JOIN enterprise_tenants t ON t.id=m.tenant_id WHERE m.user_id=$1 AND m.status IN ('active','invited') ORDER BY t.updated_at DESC`, [user.id]);
    res.json(result.rows);
  } catch (error) { next(error); } });

  router.post('/enterprise/tenants', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return; if (!gate(res)) return;
    const name = clean(req.body?.name, 120); const region = clean(req.body?.region, 80);
    if (name.length < 2 || !region) return res.status(400).json({ error: '组织名称和数据区域必填' });
    const now = Date.now(); const tenantId = makeId('tenant'); const client = await getPool().connect();
    try { await client.query('BEGIN'); await client.query(`INSERT INTO enterprise_tenants (id,name,region,status,policy_version,created_by,created_at,updated_at) VALUES ($1,$2,$3,'draft','enterprise-ethics-v1',$4,$5,$5)`, [tenantId, name, region, user.id, now]); await client.query(`INSERT INTO enterprise_memberships (tenant_id,user_id,role,status,joined_at,created_at) VALUES ($1,$2,'owner','active',$3,$3)`, [tenantId, user.id, now]); await client.query('COMMIT'); } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
    await tenantAudit(tenantId, user.id, 'tenant.create', 'tenant', tenantId, { region });
    res.status(201).json({ id: tenantId, name, region, status: 'draft', role: 'owner' });
  } catch (error) { next(error); } });

  router.get('/enterprise/tenants/:tenantId/members', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return; if (!gate(res)) return;
    const actor = await membership(req.params.tenantId, user.id); if (!actor || !['owner', 'admin'].includes(actor.role)) return res.status(403).json({ error: '需要组织管理员权限' });
    const result = await getPool().query(`SELECT m.user_id,m.role,m.status,m.joined_at,m.created_at FROM enterprise_memberships m WHERE m.tenant_id=$1 ORDER BY m.created_at`, [req.params.tenantId]);
    await tenantAudit(req.params.tenantId, user.id, 'membership.list', 'tenant', req.params.tenantId, { count: result.rowCount });
    res.json(result.rows);
  } catch (error) { next(error); } });

  router.post('/enterprise/tenants/:tenantId/members', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return; if (!gate(res)) return;
    const actor = await membership(req.params.tenantId, user.id); if (!actor || !['owner', 'admin'].includes(actor.role)) return res.status(403).json({ error: '需要组织管理员权限' });
    const email = clean(req.body?.email, 320).toLowerCase(); const role = req.body?.role === 'admin' ? 'admin' : 'member';
    if (role === 'admin' && actor.role !== 'owner') return res.status(403).json({ error: '只有组织所有者可授予管理员角色' });
    const target = (await getPool().query('SELECT id FROM users WHERE LOWER(email)=LOWER($1)', [email])).rows[0];
    if (!target) return res.status(404).json({ error: '该账号尚未注册；系统不会自动发送邀请' });
    await getPool().query(`INSERT INTO enterprise_memberships (tenant_id,user_id,role,status,joined_at,created_at) VALUES ($1,$2,$3,'active',$4,$4) ON CONFLICT (tenant_id,user_id) DO UPDATE SET role=EXCLUDED.role,status='active',joined_at=COALESCE(enterprise_memberships.joined_at,EXCLUDED.joined_at)`, [req.params.tenantId, target.id, role, Date.now()]);
    await tenantAudit(req.params.tenantId, user.id, 'membership.upsert', 'user', target.id, { role });
    res.status(201).json({ userId: target.id, role, status: 'active' });
  } catch (error) { next(error); } });

  router.patch('/enterprise/tenants/:tenantId/members/:userId', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return; if (!gate(res)) return;
    const actor = await membership(req.params.tenantId, user.id); if (!actor || actor.role !== 'owner') return res.status(403).json({ error: '只有组织所有者可变更席位' });
    if (req.params.userId === user.id) return res.status(409).json({ error: '组织所有者不能通过该接口修改自身席位' });
    const role = req.body?.role === 'admin' ? 'admin' : 'member'; const status = ['active', 'suspended', 'revoked'].includes(req.body?.status) ? req.body.status : null;
    if (!status) return res.status(400).json({ error: '席位状态无效' });
    const result = await getPool().query('UPDATE enterprise_memberships SET role=$1,status=$2 WHERE tenant_id=$3 AND user_id=$4 RETURNING user_id,role,status', [role, status, req.params.tenantId, req.params.userId]);
    if (!result.rowCount) return res.status(404).json({ error: '席位不存在' });
    await tenantAudit(req.params.tenantId, user.id, 'membership.update', 'user', req.params.userId, { role, status });
    res.json(result.rows[0]);
  } catch (error) { next(error); } });

  router.post('/enterprise/tenants/:tenantId/consents', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return; if (!gate(res)) return;
    const member = await membership(req.params.tenantId, user.id); if (!member) return res.status(403).json({ error: '不属于该组织' });
    const purpose = ['employee_growth_advisor', 'anonymous_team_aggregate'].includes(req.body?.purpose) ? req.body.purpose : null;
    const status = req.body?.status === 'granted' || req.body?.status === 'withdrawn' ? req.body.status : null;
    if (!purpose || !status) return res.status(400).json({ error: '授权格式不正确' });
    if (purpose === 'anonymous_team_aggregate' && !aggregateEnabled()) return res.status(409).json({ error: '匿名团队洞察尚未开放' });
    const now = Date.now(); await getPool().query('INSERT INTO enterprise_consents (id,tenant_id,user_id,purpose,policy_version,status,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING', [makeId('enterprise_consent'), req.params.tenantId, user.id, purpose, 'enterprise-ethics-v1', status, now]);
    await tenantAudit(req.params.tenantId, user.id, `consent.${status}`, 'user', user.id, { purpose });
    res.status(201).json({ purpose, status, policyVersion: 'enterprise-ethics-v1', createdAt: now });
  } catch (error) { next(error); } });

  router.get('/enterprise/tenants/:tenantId/consents', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return; if (!gate(res)) return;
    const member = await membership(req.params.tenantId, user.id); if (!member) return res.status(403).json({ error: '不属于该组织' });
    const result = await getPool().query(
      `SELECT DISTINCT ON (purpose) purpose,status,policy_version,created_at
       FROM enterprise_consents
       WHERE tenant_id=$1 AND user_id=$2
       ORDER BY purpose,created_at DESC`,
      [req.params.tenantId, user.id],
    );
    res.json(result.rows.map((row) => ({
      purpose: row.purpose,
      status: row.status,
      policyVersion: row.policy_version,
      createdAt: Number(row.created_at),
    })));
  } catch (error) { next(error); } });

  router.get('/enterprise/tenants/:tenantId/workspaces', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return; if (!gate(res)) return;
    const member = await membership(req.params.tenantId, user.id); if (!member) return res.status(403).json({ error: '不属于该组织' });
    const result = await getPool().query('SELECT id,title,objective,status,reflection,visibility,created_at,updated_at FROM enterprise_growth_workspaces WHERE tenant_id=$1 AND owner_user_id=$2 ORDER BY updated_at DESC', [req.params.tenantId, user.id]);
    res.json(result.rows);
  } catch (error) { next(error); } });

  router.post('/enterprise/tenants/:tenantId/workspaces', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return; if (!gate(res)) return;
    const member = await membership(req.params.tenantId, user.id); if (!member) return res.status(403).json({ error: '不属于该组织' });
    if (!(await consented(req.params.tenantId, user.id, 'employee_growth_advisor'))) return res.status(403).json({ error: '需要员工本人先授权成长顾问用途' });
    const title = clean(req.body?.title, 120); const objective = clean(req.body?.objective, 2000);
    if (title.length < 2 || objective.length < 5) return res.status(400).json({ error: '成长议题内容过短' });
    const now = Date.now(); const workspaceId = makeId('enterprise_workspace');
    const result = await getPool().query(`INSERT INTO enterprise_growth_workspaces (id,tenant_id,owner_user_id,title,objective,status,reflection,visibility,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,'active','{}'::jsonb,'private',$6,$6) RETURNING id,title,objective,status,reflection,visibility,created_at,updated_at`, [workspaceId, req.params.tenantId, user.id, title, objective, now]);
    await tenantAudit(req.params.tenantId, user.id, 'workspace.create', 'workspace', workspaceId);
    res.status(201).json(result.rows[0]);
  } catch (error) { next(error); } });

  router.put('/enterprise/tenants/:tenantId/workspaces/:workspaceId', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return; if (!gate(res)) return;
    const member = await membership(req.params.tenantId, user.id); if (!member) return res.status(403).json({ error: '不属于该组织' });
    const title = clean(req.body?.title, 120); const objective = clean(req.body?.objective, 2000); const status = ['active', 'completed', 'archived'].includes(req.body?.status) ? req.body.status : null;
    const reflection = req.body?.reflection && typeof req.body.reflection === 'object' && !Array.isArray(req.body.reflection) ? req.body.reflection : {};
    if (!title || !objective || !status || JSON.stringify(reflection).length > 8000) return res.status(400).json({ error: '成长议题格式不正确' });
    const result = await getPool().query('UPDATE enterprise_growth_workspaces SET title=$1,objective=$2,status=$3,reflection=$4::jsonb,updated_at=$5 WHERE id=$6 AND tenant_id=$7 AND owner_user_id=$8 RETURNING id,title,objective,status,reflection,visibility,created_at,updated_at', [title, objective, status, JSON.stringify(reflection), Date.now(), req.params.workspaceId, req.params.tenantId, user.id]);
    if (!result.rowCount) return res.status(404).json({ error: '私人工作区不存在' });
    await tenantAudit(req.params.tenantId, user.id, 'workspace.update', 'workspace', req.params.workspaceId, { status });
    res.json(result.rows[0]);
  } catch (error) { next(error); } });

  router.delete('/enterprise/tenants/:tenantId/workspaces/:workspaceId', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return; if (!gate(res)) return;
    const result = await getPool().query('DELETE FROM enterprise_growth_workspaces WHERE id=$1 AND tenant_id=$2 AND owner_user_id=$3', [req.params.workspaceId, req.params.tenantId, user.id]);
    if (!result.rowCount) return res.status(404).json({ error: '私人工作区不存在' });
    await tenantAudit(req.params.tenantId, user.id, 'workspace.delete', 'workspace', req.params.workspaceId);
    res.status(204).end();
  } catch (error) { next(error); } });

  router.get('/enterprise/tenants/:tenantId/team-aggregate', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return; if (!gate(res)) return;
    if (!aggregateEnabled()) return res.status(409).json({ error: '匿名团队洞察尚未开放' });
    const member = await membership(req.params.tenantId, user.id); if (!member || !['owner', 'admin'].includes(member.role)) return res.status(403).json({ error: '需要组织管理员权限' });
    const consentCount = Number((await getPool().query(`SELECT COUNT(DISTINCT user_id)::int count FROM enterprise_consents WHERE tenant_id=$1 AND purpose='anonymous_team_aggregate' AND status='granted' AND NOT EXISTS (SELECT 1 FROM enterprise_consents newer WHERE newer.tenant_id=enterprise_consents.tenant_id AND newer.user_id=enterprise_consents.user_id AND newer.purpose=enterprise_consents.purpose AND newer.created_at>enterprise_consents.created_at)`, [req.params.tenantId])).rows[0].count);
    if (consentCount < 5) return res.status(409).json({ error: '授权样本少于 5 人，禁止生成团队洞察' });
    const result = await getPool().query(`SELECT status,COUNT(*)::int count FROM enterprise_growth_workspaces WHERE tenant_id=$1 AND owner_user_id IN (SELECT user_id FROM enterprise_consents c WHERE c.tenant_id=$1 AND c.purpose='anonymous_team_aggregate' AND c.status='granted' AND NOT EXISTS (SELECT 1 FROM enterprise_consents n WHERE n.tenant_id=c.tenant_id AND n.user_id=c.user_id AND n.purpose=c.purpose AND n.created_at>c.created_at)) GROUP BY status`, [req.params.tenantId]);
    await tenantAudit(req.params.tenantId, user.id, 'aggregate.read', 'tenant', req.params.tenantId, { sampleSize: consentCount });
    res.json({ sampleSize: consentCount, minimumSampleSize: 5, workspaceStatusCounts: result.rows, containsIndividualData: false });
  } catch (error) { next(error); } });

  return router;
}

module.exports = { createEnterpriseRouter };
