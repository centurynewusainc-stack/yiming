const crypto = require('crypto');
const express = require('express');
const { getPool } = require('../db');

const CATEGORIES = new Set(['relationships', 'career', 'wealth', 'family', 'wellbeing', 'general']);
const RATINGS = new Set(['general', 'sensitive']);
const REPORT_REASONS = new Set(['spam', 'privacy', 'harassment', 'misinformation', 'other']);
const PUBLIC_ENABLED = () => process.env.COMMUNITY_PUBLIC_ENABLED === '1';
const id = (prefix) => `${prefix}_${crypto.randomBytes(12).toString('hex')}`;
const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const moderatorEmails = () => new Set(
  String(process.env.COMMUNITY_MODERATOR_EMAILS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean),
);
const isModerator = (user) => moderatorEmails().has(String(user.email || '').toLowerCase());
const aliasFor = (ownerId) => `星友-${crypto.createHash('sha256').update(`community:${ownerId}`).digest('hex').slice(0, 8)}`;

const PRIVACY_PATTERNS = [
  /(?:身份证|证件号)[：:\s]*[0-9Xx]{10,20}/u,
  /(?:手机|电话|微信)[：:\s]*1[3-9]\d{9}/u,
  /\b1[3-9]\d{9}\b/u,
  /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/iu,
  /(?:出生|生于)[^。\n]{0,12}(?:19|20)\d{2}[-/.年]\d{1,2}[-/.月]\d{1,2}/u,
];
const containsDirectIdentifier = (value) => PRIVACY_PATTERNS.some((pattern) => pattern.test(value));

const publicTopic = (row) => ({
  id: row.id,
  authorAlias: row.author_alias,
  title: row.title,
  body: row.body,
  category: row.category,
  contentRating: row.content_rating,
  status: row.status,
  createdAt: Number(row.created_at),
  updatedAt: Number(row.updated_at),
  publishedAt: row.published_at == null ? null : Number(row.published_at),
});

function createCommunityRouter({ requireUser, audit }) {
  const router = express.Router();

  router.get('/community/status', async (req, res, next) => {
    try {
      const user = await requireUser(req, res); if (!user) return;
      res.json({ publicEnabled: PUBLIC_ENABLED(), canModerate: isModerator(user), policyVersion: 'community-v1' });
    } catch (error) { next(error); }
  });

  router.get('/community/topics', async (req, res, next) => {
    try {
      const user = await requireUser(req, res); if (!user) return;
      const scope = req.query.scope === 'public' ? 'public' : 'mine';
      if (scope === 'public' && !PUBLIC_ENABLED()) return res.json([]);
      const result = scope === 'mine'
        ? await getPool().query('SELECT * FROM community_topics WHERE owner_id=$1 ORDER BY updated_at DESC LIMIT 100', [user.id])
        : await getPool().query(`SELECT t.* FROM community_topics t WHERE t.status='published' AND NOT EXISTS (SELECT 1 FROM community_blocks b WHERE b.owner_id=$1 AND b.blocked_author_alias=t.author_alias) ORDER BY t.published_at DESC LIMIT 100`, [user.id]);
      res.json(result.rows.map(publicTopic));
    } catch (error) { next(error); }
  });

  router.post('/community/topics', async (req, res, next) => {
    try {
      const user = await requireUser(req, res); if (!user) return;
      const title = text(req.body?.title, 100);
      const body = text(req.body?.body, 4000);
      const category = CATEGORIES.has(req.body?.category) ? req.body.category : 'general';
      const contentRating = RATINGS.has(req.body?.contentRating) ? req.body.contentRating : 'general';
      if (title.length < 4 || body.length < 10) return res.status(400).json({ error: '主题标题或正文过短' });
      if (containsDirectIdentifier(`${title}\n${body}`)) return res.status(422).json({ error: '内容疑似包含联系方式、证件号或完整出生日期，请脱敏后再保存' });
      const now = Date.now();
      const row = (await getPool().query('INSERT INTO community_topics (id,owner_id,author_alias,title,body,category,content_rating,status,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9) RETURNING *', [id('topic'), user.id, aliasFor(user.id), title, body, category, contentRating, 'draft', now])).rows[0];
      await audit(user.id, 'community.topic.create', { topicId: row.id });
      res.status(201).json(publicTopic(row));
    } catch (error) { next(error); }
  });

  router.patch('/community/topics/:topicId', async (req, res, next) => {
    try {
      const user = await requireUser(req, res); if (!user) return;
      const title = text(req.body?.title, 100);
      const body = text(req.body?.body, 4000);
      const category = CATEGORIES.has(req.body?.category) ? req.body.category : 'general';
      const contentRating = RATINGS.has(req.body?.contentRating) ? req.body.contentRating : 'general';
      if (title.length < 4 || body.length < 10) return res.status(400).json({ error: '主题标题或正文过短' });
      if (containsDirectIdentifier(`${title}\n${body}`)) return res.status(422).json({ error: '内容疑似包含直接身份信息，请脱敏后再保存' });
      const result = await getPool().query(`UPDATE community_topics SET title=$1,body=$2,category=$3,content_rating=$4,status='draft',moderation_reason=NULL,updated_at=$5,published_at=NULL WHERE id=$6 AND owner_id=$7 AND status IN ('draft','rejected') RETURNING *`, [title, body, category, contentRating, Date.now(), req.params.topicId, user.id]);
      if (!result.rowCount) return res.status(409).json({ error: '只有草稿或被退回主题可以编辑' });
      await audit(user.id, 'community.topic.update', { topicId: req.params.topicId });
      res.json(publicTopic(result.rows[0]));
    } catch (error) { next(error); }
  });

  router.post('/community/topics/:topicId/submit', async (req, res, next) => {
    try {
      const user = await requireUser(req, res); if (!user) return;
      const result = await getPool().query(`UPDATE community_topics SET status='pending_review',moderation_reason=NULL,updated_at=$1 WHERE id=$2 AND owner_id=$3 AND status IN ('draft','rejected') RETURNING *`, [Date.now(), req.params.topicId, user.id]);
      if (!result.rowCount) return res.status(409).json({ error: '当前主题不能提交审核' });
      await audit(user.id, 'community.topic.submit', { topicId: req.params.topicId });
      res.json(publicTopic(result.rows[0]));
    } catch (error) { next(error); }
  });

  router.delete('/community/topics/:topicId', async (req, res, next) => {
    try {
      const user = await requireUser(req, res); if (!user) return;
      const result = await getPool().query('DELETE FROM community_topics WHERE id=$1 AND owner_id=$2', [req.params.topicId, user.id]);
      if (!result.rowCount) return res.status(404).json({ error: '主题不存在' });
      await audit(user.id, 'community.topic.delete', { topicId: req.params.topicId });
      res.status(204).end();
    } catch (error) { next(error); }
  });

  router.post('/community/topics/:topicId/reports', async (req, res, next) => {
    try {
      const user = await requireUser(req, res); if (!user) return;
      const reason = REPORT_REASONS.has(req.body?.reason) ? req.body.reason : null;
      if (!reason) return res.status(400).json({ error: '举报原因无效' });
      const topic = await getPool().query(`SELECT id FROM community_topics WHERE id=$1 AND status='published'`, [req.params.topicId]);
      if (!topic.rowCount) return res.status(404).json({ error: '公开主题不存在' });
      const reportId = id('report');
      await getPool().query(`INSERT INTO community_reports (id,topic_id,reporter_owner_id,reason,detail,status,created_at) VALUES ($1,$2,$3,$4,$5,'open',$6) ON CONFLICT (topic_id,reporter_owner_id,reason) DO UPDATE SET detail=EXCLUDED.detail,status='open',created_at=EXCLUDED.created_at`, [reportId, req.params.topicId, user.id, reason, text(req.body?.detail, 500) || null, Date.now()]);
      await audit(user.id, 'community.topic.report', { topicId: req.params.topicId, reason });
      res.status(201).json({ accepted: true });
    } catch (error) { next(error); }
  });

  router.post('/community/blocks', async (req, res, next) => {
    try {
      const user = await requireUser(req, res); if (!user) return;
      const authorAlias = text(req.body?.authorAlias, 80);
      if (!authorAlias || authorAlias === aliasFor(user.id)) return res.status(400).json({ error: '屏蔽对象无效' });
      await getPool().query('INSERT INTO community_blocks (owner_id,blocked_author_alias,created_at) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [user.id, authorAlias, Date.now()]);
      await audit(user.id, 'community.author.block', { authorAlias });
      res.status(201).json({ authorAlias });
    } catch (error) { next(error); }
  });

  router.get('/community/blocks', async (req, res, next) => {
    try {
      const user = await requireUser(req, res); if (!user) return;
      const result = await getPool().query(
        'SELECT blocked_author_alias,created_at FROM community_blocks WHERE owner_id=$1 ORDER BY created_at DESC,blocked_author_alias',
        [user.id],
      );
      res.json(result.rows.map((row) => ({
        authorAlias: row.blocked_author_alias,
        blockedAt: Number(row.created_at),
      })));
    } catch (error) { next(error); }
  });

  router.delete('/community/blocks/:authorAlias', async (req, res, next) => {
    try {
      const user = await requireUser(req, res); if (!user) return;
      await getPool().query('DELETE FROM community_blocks WHERE owner_id=$1 AND blocked_author_alias=$2', [user.id, req.params.authorAlias]);
      await audit(user.id, 'community.author.unblock', { authorAlias: req.params.authorAlias });
      res.status(204).end();
    } catch (error) { next(error); }
  });

  router.get('/community/moderation/queue', async (req, res, next) => {
    try {
      const user = await requireUser(req, res); if (!user) return;
      if (!isModerator(user)) return res.status(403).json({ error: '需要社区审核权限' });
      const result = await getPool().query(`SELECT t.*,COUNT(r.id)::int AS report_count FROM community_topics t LEFT JOIN community_reports r ON r.topic_id=t.id AND r.status='open' WHERE t.status='pending_review' OR r.id IS NOT NULL GROUP BY t.id ORDER BY report_count DESC,t.updated_at ASC LIMIT 200`);
      res.json(result.rows.map((row) => ({ ...publicTopic(row), reportCount: Number(row.report_count) })));
    } catch (error) { next(error); }
  });

  router.post('/community/moderation/:topicId/decision', async (req, res, next) => {
    try {
      const user = await requireUser(req, res); if (!user) return;
      if (!isModerator(user)) return res.status(403).json({ error: '需要社区审核权限' });
      const decision = ['publish', 'reject', 'remove', 'restore'].includes(req.body?.decision) ? req.body.decision : null;
      if (!decision) return res.status(400).json({ error: '审核决定无效' });
      if ((decision === 'publish' || decision === 'restore') && !PUBLIC_ENABLED()) return res.status(409).json({ error: '公开社区功能门尚未开启' });
      const nextStatus = { publish: 'published', reject: 'rejected', remove: 'removed', restore: 'published' }[decision];
      const now = Date.now();
      const client = await getPool().connect();
      try {
        await client.query('BEGIN');
        const result = await client.query('UPDATE community_topics SET status=$1,moderation_reason=$2,updated_at=$3,published_at=CASE WHEN $1=$4 THEN $3 ELSE published_at END WHERE id=$5 RETURNING *', [nextStatus, text(req.body?.reason, 500) || null, now, 'published', req.params.topicId]);
        if (!result.rowCount) { await client.query('ROLLBACK'); return res.status(404).json({ error: '主题不存在' }); }
        await client.query('INSERT INTO community_moderation_actions (id,topic_id,moderator_owner_id,decision,reason,created_at) VALUES ($1,$2,$3,$4,$5,$6)', [id('moderation'), req.params.topicId, user.id, decision, text(req.body?.reason, 500) || null, now]);
        await client.query(`UPDATE community_reports SET status='resolved',resolved_at=$1 WHERE topic_id=$2 AND status='open'`, [now, req.params.topicId]);
        await client.query('COMMIT');
        await audit(user.id, 'community.moderation.decision', { topicId: req.params.topicId, decision });
        res.json(publicTopic(result.rows[0]));
      } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
    } catch (error) { next(error); }
  });

  return router;
}

module.exports = { createCommunityRouter };
