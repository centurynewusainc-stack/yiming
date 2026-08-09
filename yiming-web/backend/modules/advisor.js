const crypto = require('crypto');
const express = require('express');
const { getPool } = require('../db');

const CATEGORIES = new Set(['relationship', 'career', 'wealth', 'family', 'fortune', 'dream']);
const STATUSES = new Set(['active', 'completed', 'archived']);
const text = (value, max = 2000) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const ids = (value, max = 40) => Array.isArray(value) ? [...new Set(value.filter((item) => typeof item === 'string' && /^[A-Za-z0-9_-]{3,160}$/.test(item)))].slice(0, max) : [];
const readTime = (value) => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : null;
const rowId = (prefix) => `${prefix}${crypto.randomBytes(12).toString('hex')}`;
const strings = (value) => Array.isArray(value) ? value.map((item) => text(item, 400)).filter(Boolean).slice(0, 8) : [];
const normalizeOptions = (value) => Array.isArray(value) ? value.flatMap((row) => { const label = text(row?.label, 240); return label ? [{ id: text(row.id, 160) || rowId('option_'), label, benefits: strings(row.benefits), risks: strings(row.risks), assumptions: strings(row.assumptions) }] : []; }).slice(0, 8) : [];
const normalizeRisks = (value) => Array.isArray(value) ? value.flatMap((row) => { const label = text(row?.label, 300); return label ? [{ id: text(row.id, 160) || rowId('risk_'), label, severity: ['low','medium','high'].includes(row.severity) ? row.severity : 'medium', mitigation: text(row.mitigation, 500) }] : []; }).slice(0, 20) : [];
const normalizeActions = (value) => Array.isArray(value) ? value.flatMap((row) => { const label = text(row?.label, 300); return label ? [{ id: text(row.id, 160) || rowId('action_'), label, status: ['pending','completed','cancelled'].includes(row.status) ? row.status : 'pending', ...(readTime(row.dueAt) ? { dueAt: readTime(row.dueAt) } : {}) }] : []; }).slice(0, 30) : [];
const normalizeExperiments = (value) => Array.isArray(value) ? value.flatMap((row) => { const hypothesis=text(row?.hypothesis,500); const metric=text(row?.metric,240); if(!hypothesis||!metric)return []; return [{id:text(row.id,160)||rowId('experiment_'),hypothesis,metric,baseline:text(row.baseline,240),target:text(row.target,240),observed:text(row.observed,500),status:['planned','running','reviewed','cancelled'].includes(row.status)?row.status:'planned',startedAt:readTime(row.startedAt),reviewDueAt:readTime(row.reviewDueAt),linkedMemoryEventIds:ids(row.linkedMemoryEventIds,20)}]; }).slice(0,12) : [];
const normalizeWorkspace = (body, id, now) => {
  const title = text(body?.title, 160); const category = CATEGORIES.has(body?.category) ? body.category : null;
  if (!title || !category) return null;
  return { id, title, category, status: STATUSES.has(body.status) ? body.status : 'active', objective: text(body.objective), linkedGoalId: text(body.linkedGoalId, 160) || null, consultationIds: ids(body.consultationIds), timeSignalIds: ids(body.timeSignalIds), options: normalizeOptions(body.options), risks: normalizeRisks(body.risks), actions: normalizeActions(body.actions), experiments:normalizeExperiments(body.experiments), reviewDueAt: readTime(body.reviewDueAt), createdAt: readTime(body.createdAt) || now, updatedAt: now };
};
const toPublic = (row, reviews = []) => ({ id: row.id, title: row.title, category: row.category, status: row.status, objective: row.objective, ...(row.linked_goal_id ? { linkedGoalId: row.linked_goal_id } : {}), consultationIds: row.consultation_ids || [], timeSignalIds: row.time_signal_ids || [], options: row.options || [], risks: row.risks || [], actions: row.actions || [], experiments:row.experiments||[], ...(row.review_due_at ? { reviewDueAt: Number(row.review_due_at) } : {}), reviews: reviews.map((item) => ({ id: item.id, workspaceId: item.workspace_id, outcome: item.outcome, decision: item.decision, nextAction: item.next_action, createdAt: Number(item.created_at) })), createdAt: Number(row.created_at), updatedAt: Number(row.updated_at) });

function createAdvisorRouter({ requireUser, audit }) {
  const router = express.Router();
  router.get('/advisor/workspaces', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    const [workspaces, reviews] = await Promise.all([getPool().query('SELECT * FROM advisor_workspaces WHERE owner_id=$1 ORDER BY updated_at DESC LIMIT 100', [user.id]), getPool().query('SELECT * FROM advisor_reviews WHERE owner_id=$1 ORDER BY created_at DESC LIMIT 500', [user.id])]);
    const byWorkspace = new Map(); for (const review of reviews.rows) byWorkspace.set(review.workspace_id, [...(byWorkspace.get(review.workspace_id) || []), review]);
    res.json(workspaces.rows.map((row) => toPublic(row, byWorkspace.get(row.id) || [])));
  } catch (error) { next(error); } });
  router.put('/advisor/workspaces/:id', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return;
    const id = /^[A-Za-z0-9_-]{3,160}$/.test(req.params.id) ? req.params.id : null; const now = Date.now(); const item = id ? normalizeWorkspace(req.body, id, now) : null;
    if (!item) return res.status(400).json({ error: '顾问议题格式不正确' });
    const result = await getPool().query(`INSERT INTO advisor_workspaces (id,owner_id,title,category,status,objective,linked_goal_id,consultation_ids,time_signal_ids,options,risks,actions,experiments,review_due_at,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10::jsonb,$11::jsonb,$12::jsonb,$13::jsonb,$14,$15,$16) ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title,category=EXCLUDED.category,status=EXCLUDED.status,objective=EXCLUDED.objective,linked_goal_id=EXCLUDED.linked_goal_id,consultation_ids=EXCLUDED.consultation_ids,time_signal_ids=EXCLUDED.time_signal_ids,options=EXCLUDED.options,risks=EXCLUDED.risks,actions=EXCLUDED.actions,experiments=EXCLUDED.experiments,review_due_at=EXCLUDED.review_due_at,updated_at=EXCLUDED.updated_at WHERE advisor_workspaces.owner_id=EXCLUDED.owner_id RETURNING *`, [item.id,user.id,item.title,item.category,item.status,item.objective,item.linkedGoalId,JSON.stringify(item.consultationIds),JSON.stringify(item.timeSignalIds),JSON.stringify(item.options),JSON.stringify(item.risks),JSON.stringify(item.actions),JSON.stringify(item.experiments),item.reviewDueAt,item.createdAt,item.updatedAt]);
    if (!result.rowCount) return res.status(409).json({ error: '顾问议题 ID 已被占用' });
    const reviews = await getPool().query('SELECT * FROM advisor_reviews WHERE workspace_id=$1 AND owner_id=$2 ORDER BY created_at DESC', [item.id, user.id]); await audit(user.id, 'advisor_workspace.upsert', { id: item.id, status: item.status }); res.json(toPublic(result.rows[0], reviews.rows));
  } catch (error) { next(error); } });
  router.post('/advisor/workspaces/:id/reviews', async (req, res, next) => { try {
    const user = await requireUser(req, res); if (!user) return; const outcome = text(req.body?.outcome); if (!outcome) return res.status(400).json({ error: '复盘结果不能为空' });
    const existing = await getPool().query('SELECT id FROM advisor_workspaces WHERE id=$1 AND owner_id=$2', [req.params.id, user.id]); if (!existing.rowCount) return res.status(404).json({ error: '顾问议题不存在' });
    const review = { id: rowId('review_'), workspaceId: req.params.id, outcome, decision: text(req.body?.decision), nextAction: text(req.body?.nextAction), createdAt: Date.now() };
    await getPool().query('INSERT INTO advisor_reviews (id,workspace_id,owner_id,outcome,decision,next_action,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)', [review.id,review.workspaceId,user.id,review.outcome,review.decision,review.nextAction,review.createdAt]); await getPool().query('UPDATE advisor_workspaces SET updated_at=$1 WHERE id=$2 AND owner_id=$3', [review.createdAt, review.workspaceId, user.id]); await audit(user.id, 'advisor_review.create', { workspaceId: review.workspaceId, reviewId: review.id }); res.status(201).json(review);
  } catch (error) { next(error); } });
  router.delete('/advisor/workspaces/:id', async (req, res, next) => { try { const user = await requireUser(req, res); if (!user) return; const result = await getPool().query('DELETE FROM advisor_workspaces WHERE id=$1 AND owner_id=$2', [req.params.id,user.id]); if (!result.rowCount) return res.status(404).json({ error: '顾问议题不存在' }); await audit(user.id, 'advisor_workspace.delete', { id: req.params.id }); res.status(204).end(); } catch (error) { next(error); } });
  return router;
}

module.exports = { createAdvisorRouter, normalizeWorkspace, toPublic };
