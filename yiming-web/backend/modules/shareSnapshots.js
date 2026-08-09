const express = require('express');
const crypto = require('crypto');
const { loadShareState, saveShareState } = require('./shareStore');
const postgresShareStore = require('../db/postgresShareStore');
const postgresAuthStore = require('../db/postgresAuthStore');
const { getAuthStore } = require('./authStore');
const {
  hasSubstantialChartText,
  sanitizeBasisSignals,
  sanitizeDisplayProse,
  sanitizeConsultationSummary,
} = require('./knowledgeTopicTitles');

const initialState = loadShareState();
const anonymousUsers = new Map(initialState.anonymousUsers.map((user) => [user.id, user]));
const shareSnapshots = new Map(initialState.shareSnapshots.map((snapshot) => [snapshot.id, snapshot]));

const createId = (prefix) => `${prefix}_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;

const isNonEmptyString = (value) => typeof value === 'string' && hasSubstantialChartText(value.trim());

const ALLOWED_METHODS = new Set(['liuyao', 'qimen', 'bazi', 'zhougong', 'palmistry']);
const ALLOWED_PREFERRED_STYLES = new Set(['professional', 'gentle', 'deep']);
const usesPostgres = () => process.env.DATA_STORE === 'postgres' || process.env.SHARE_STORE === 'postgres';
const usesPostgresAuth = () => process.env.DATA_STORE === 'postgres' || process.env.AUTH_STORE === 'postgres';

const sanitizeMethod = (value) => (isNonEmptyString(value) && ALLOWED_METHODS.has(value) ? value : undefined);

const sanitizePreferredStyle = (value) =>
  isNonEmptyString(value) && ALLOWED_PREFERRED_STYLES.has(value) ? value : undefined;

/** 正文清洗已迁至 knowledgeTopicTitles.sanitizeDisplayProse */

const preferredStyleLabelFromSlug = (style) => {
  if (style === 'gentle') return '温和安抚';
  if (style === 'deep') return '深入分析';
  return '专业清晰';
};

/** 与前端 MethodReadingBoundary / categoryActionPlan 同源，改文案时两边一起改 */
const CATEGORY_FOLLOW_UP_HINTS = {
  感情关系: '议题行动：把最想确认的态度拆成一个可观察的小互动目标；避免催促、赌气或一次性摊牌',
  事业发展: '议题行动：列出这次推进最关键的 1-2 个可验证条件；避免在关键条件未齐时仓促辞职或签约',
  财富规划: '议题行动：先写清这笔收益的上限、止损与观察窗口；避免一次重仓或被短期波动绑架',
  家庭事务: '议题行动：只挑一件具体事项谈清责任与时间节点；避免一次谈太多议题把场面谈崩',
  梦境解析: '议题行动：写下梦里最反复的一个意象，并对应到现实里一件未完成的事；避免把梦写成必然应验的预言',
  综合运势: '议题行动：先写下本周 1-2 个可观察的节奏指标（精力、反馈、资源）；避免在节奏未稳时大幅加减码',
};

const ACTION_HINT_LABEL = '议题行动：'

/** 议题行动正文：去掉标签后仍须实质文本，拒「议题行动：—」类空壳 */
const readCategoryActionPayload = (value) => {
  const text = typeof value === 'string' ? value.trim() : ''
  if (!text) return ''
  const idx = text.indexOf(ACTION_HINT_LABEL)
  return idx >= 0 ? text.slice(idx + ACTION_HINT_LABEL.length).trim() : text
}

const hasValidCategoryActionHint = (value) =>
  hasSubstantialChartText(readCategoryActionPayload(value))

/** 落盘/读出：空壳议题行动按类别回填；无类别则省略 */
const sanitizeCategoryActionHint = (value, categoryLabel) => {
  if (hasValidCategoryActionHint(value)) return String(value).trim()
  const label = typeof categoryLabel === 'string' ? categoryLabel.trim() : ''
  return CATEGORY_FOLLOW_UP_HINTS[label] || undefined
}

const READING_BOUNDARIES = {
  zhougong: {
    title: '解梦阅读边界',
    body: '程序梦象是象征提醒与情绪底色，不是预言；解读避免恐吓式断语，落到可执行的现实动作。',
  },
  palmistry: {
    title: '手相阅读边界',
    body: '用于节奏与边界提醒，不是医疗诊断，也不是寿命或疾病断言；咨询主线字段为启发式（非图像识别定论），请优先落到可执行的减负与边界动作。',
  },
  liuyao: {
    title: '六爻阅读边界',
    body: '程序卦象与应期是节奏线索，不是吉凶宣判；世应六冲/六合/六害/相刑、空亡、月破、日破、化进/化退、日害、月害、日刑、月刑、三合与日/月半合仅以程序检出为准，解读避免恐吓式断语，落到可观察、可撤回的小动作。',
  },
  qimen: {
    title: '奇门阅读边界',
    body: '局数、值使值符与用神宫是时空入口线索，不是定局预言；伏吟/反吟/门迫/星迫/空亡、击刑与入墓仅以程序检出为准，先用低风险试探，再决定是否加压。',
  },
  bazi: {
    title: '八字阅读边界',
    body: '日主强弱与十神结构是阶段节奏线索，不是命运宣判；日月/日时/年日/月时/年月/年时六冲/六合/六害/相刑/半合与空亡仅以程序检出为准，解读避免恐吓式断语，落到可观察、可执行的小调整。',
  },
};

const sanitizeSnapshot = (snapshot) => {
  const preferredStyle = sanitizePreferredStyle(snapshot.preferredStyle);
  const preferredStyleLabel = isNonEmptyString(snapshot.preferredStyleLabel)
    ? snapshot.preferredStyleLabel.trim()
    : preferredStyle
      ? preferredStyleLabelFromSlug(preferredStyle)
      : undefined;
  return {
    title: sanitizeDisplayProse(snapshot.title) || '一份咨询摘要',
    method: sanitizeMethod(snapshot.method),
    methodLabel: isNonEmptyString(snapshot.methodLabel) ? snapshot.methodLabel : '咨询方法',
    categoryLabel: isNonEmptyString(snapshot.categoryLabel) ? snapshot.categoryLabel : undefined,
    preferredStyle,
    preferredStyleLabel,
    conclusion: sanitizeConsultationSummary(snapshot.conclusion) || '当前已有一份可分享摘要。',
    basisSignals: Array.isArray(snapshot.basisSignals)
      ? sanitizeBasisSignals(snapshot.basisSignals, 3)
      : [],
    translation: sanitizeConsultationSummary(snapshot.translation) || '这份摘要已做脱敏处理。',
    action: sanitizeConsultationSummary(snapshot.action) || '先从一个最小动作开始。',
    timeline: sanitizeConsultationSummary(snapshot.timeline) || '先观察近期变化。',
    posterHook: sanitizeDisplayProse(snapshot.posterHook) || '先稳住节奏，再看真实反馈',
    categoryActionHint: sanitizeCategoryActionHint(snapshot.categoryActionHint, snapshot.categoryLabel),
  };
};

const toPublicSnapshot = (snapshot) => {
  const {
    id,
    title,
    method,
    methodLabel,
    categoryLabel,
    preferredStyle,
    preferredStyleLabel,
    conclusion,
    basisSignals,
    translation,
    action,
    timeline,
    posterHook,
    categoryActionHint,
    createdAt,
    expiresAt,
  } = snapshot;
  return {
    id,
    title,
    method,
    methodLabel,
    categoryLabel,
    preferredStyle,
    preferredStyleLabel,
    conclusion,
    basisSignals,
    translation,
    action,
    timeline,
    posterHook,
    categoryActionHint: sanitizeCategoryActionHint(categoryActionHint, categoryLabel),
    createdAt,
    expiresAt,
  };
};

const persistState = () => {
  const currentState = loadShareState();

  saveShareState({
    anonymousUsers: Array.from(anonymousUsers.values()),
    shareSnapshots: Array.from(shareSnapshots.values()),
    consultationRecords: currentState.consultationRecords,
  });
};

/** 分享 owner 可以是匿名用户或正式账号 */
const ownerExists = (ownerId) =>
  anonymousUsers.has(ownerId) || Boolean(getAuthStore().findUserById(ownerId));

const isExpiredSnapshot = (snapshot) =>
  typeof snapshot?.expiresAt === 'number' && snapshot.expiresAt <= Date.now();

/** 账号绑定：迁移匿名 owner 的分享快照并移除匿名用户行；幂等，返回迁移条数 */
const migrateAnonymousOwnerToAccount = (fromOwnerId, toOwnerId) => {
  if (!isNonEmptyString(fromOwnerId) || !isNonEmptyString(toOwnerId) || fromOwnerId === toOwnerId) {
    return 0;
  }

  if (usesPostgres()) {
    return postgresShareStore.migrateAnonymousOwnerToAccount(fromOwnerId, toOwnerId);
  }

  let migrated = 0;
  for (const snapshot of Array.from(shareSnapshots.values())) {
    if (snapshot.ownerId !== fromOwnerId) continue;
    shareSnapshots.set(snapshot.id, { ...snapshot, ownerId: toOwnerId });
    migrated += 1;
  }

  const removedAnonymousUser = anonymousUsers.delete(fromOwnerId);

  if (migrated > 0 || removedAnonymousUser) {
    persistState();
  }

  return migrated;
};

const buildShareShell = (snapshotId) => `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>分享摘要</title>
    <style>
      :root { color-scheme: dark; }
      body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #050507; color: #f5f5f5; }
      .wrap { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; background: radial-gradient(1200px 600px at 70% -10%, #141B33 0%, #050507 60%); }
      .card { width: min(760px, 100%); border: 1px solid rgba(34, 48, 92, 0.65); border-radius: 28px; background: linear-gradient(180deg, #0A0A0E 0%, #050507 100%); box-shadow: 0 24px 80px rgba(20, 27, 51, 0.5); padding: 28px; }
      .eyebrow { display: inline-block; color: #7C8FD4; font-size: 12px; font-weight: 800; letter-spacing: 0.18em; text-transform: uppercase; }
      h1 { margin: 14px 0 10px; font-size: clamp(30px, 6vw, 52px); line-height: 1.08; font-family: 'Songti SC', 'STSong', serif; }
      .hook { margin: 0 0 18px; color: #FFAD33; font-size: 20px; font-weight: 700; }
      .lead, .panel, li { line-height: 1.7; color: #dfdfdf; }
      .lead { margin: 0; padding: 18px; border-radius: 20px; background: rgba(10, 10, 14, 0.6); border: 1px solid #1E1E2A; }
      .grid { display: grid; gap: 12px; margin-top: 16px; }
      .grid.two { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
      .grid.meta { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); }
      .panel { border-radius: 20px; background: #101018; border: 1px solid #1E1E2A; padding: 18px; }
      .label { margin: 0 0 8px; color: #FF9900; font-size: 14px; font-weight: 700; }
      .meta-label { margin: 0 0 8px; color: #7C8FD4; font-size: 12px; font-weight: 700; }
      ul { margin: 0; padding-left: 18px; }
      .empty, .error { text-align: center; }
      .error { color: #ffb4b4; }
    </style>
  </head>
  <body>
    <main class="wrap">
      <div id="share-root" class="card empty" data-snapshot-id="${snapshotId}">正在加载分享摘要...</div>
    </main>
    <script>
      const root = document.getElementById('share-root');
      const snapshotId = root && root.dataset ? root.dataset.snapshotId : '';
      const snapshotUrl = '/api/share-snapshots/${snapshotId}';
      const CATEGORY_FOLLOW_UP_HINTS = ${JSON.stringify(CATEGORY_FOLLOW_UP_HINTS)};
      const READING_BOUNDARIES = ${JSON.stringify(READING_BOUNDARIES)};

      const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[character]));

      const renderList = (items) => {
        if (!Array.isArray(items) || items.length === 0) return '';
        return '<ul>' + items.map((item) => '<li>' + escapeHtml(item) + '</li>').join('') + '</ul>';
      };

      const resolveReadingBoundary = (snapshot) => {
        const method =
          snapshot.method === 'zhougong' ||
          snapshot.method === 'palmistry' ||
          snapshot.method === 'liuyao' ||
          snapshot.method === 'qimen' ||
          snapshot.method === 'bazi'
            ? snapshot.method
            : String(snapshot.methodLabel || '').includes('解梦')
              ? 'zhougong'
              : String(snapshot.methodLabel || '').includes('手相')
                ? 'palmistry'
                : String(snapshot.methodLabel || '').includes('六爻')
                  ? 'liuyao'
                  : String(snapshot.methodLabel || '').includes('奇门')
                    ? 'qimen'
                    : String(snapshot.methodLabel || '').includes('八字')
                      ? 'bazi'
                      : '';
        return READING_BOUNDARIES[method] || null;
      };

      const resolveCategoryActionHint = (snapshot) => {
        const raw = typeof snapshot.categoryActionHint === 'string' ? snapshot.categoryActionHint.trim() : '';
        const actionLabel = '议题行动：';
        const payload = raw.includes(actionLabel)
          ? raw.slice(raw.indexOf(actionLabel) + actionLabel.length).trim()
          : raw;
        const substantial = /[^\\s·・\\-—–（）()【】\\[\\]「」""'']/u.test(payload);
        if (raw && substantial) return raw;
        const label = typeof snapshot.categoryLabel === 'string' ? snapshot.categoryLabel.trim() : '';
        return CATEGORY_FOLLOW_UP_HINTS[label] || '';
      };

      if (root && snapshotId) {
        fetch(snapshotUrl)
          .then((response) => (response.ok ? response.json() : Promise.reject(new Error('快照不存在'))))
          .then((snapshot) => {
            root.className = 'card';
            const boundary = resolveReadingBoundary(snapshot);
            const categoryActionHint = resolveCategoryActionHint(snapshot);
            root.innerHTML = [
              '<p class="eyebrow">可分享摘要</p>',
              '<h1>' + escapeHtml(snapshot.title || '分享摘要') + '</h1>',
              '<p class="hook">' + escapeHtml(snapshot.posterHook || '先稳住节奏，再看真实反馈') + '</p>',
              boundary
                ? '<section class="panel"><p class="label">' + escapeHtml(boundary.title) + '</p><div>' + escapeHtml(boundary.body) + '</div></section>'
                : '',
              categoryActionHint
                ? '<p style="margin-top:16px;color:#aaaaaa;font-size:14px;line-height:1.75;">' + escapeHtml(categoryActionHint) + '</p>'
                : '',
              '<p class="lead">' + escapeHtml(snapshot.conclusion || '') + '</p>',
              '<div class="grid meta">',
              '<section class="panel"><p class="meta-label">采用方法</p><div>' + escapeHtml(snapshot.methodLabel || '') + (snapshot.categoryLabel ? '<div style="margin-top:8px;display:inline-block;border:1px solid rgba(255,153,0,0.35);border-radius:999px;padding:2px 10px;color:#ffd699;font-size:12px;">' + escapeHtml(snapshot.categoryLabel) + '</div>' : '') + (snapshot.preferredStyleLabel ? '<div style="margin-top:8px;display:inline-block;border:1px solid #555;border-radius:999px;padding:2px 10px;color:#cccccc;font-size:12px;">' + escapeHtml(snapshot.preferredStyleLabel) + '</div>' : '') + '</div></section>',
              '<section class="panel"><p class="meta-label">程序盘面摘要</p>' + renderList(snapshot.basisSignals) + '</section>',
              '</div>',
              '<div class="grid two">',
              '<section class="panel"><p class="label">白话解释</p><div>' + escapeHtml(snapshot.translation || '') + '</div></section>',
              '<section class="panel"><p class="label">建议先做</p><div>' + escapeHtml(snapshot.action || '') + '</div></section>',
              '<section class="panel"><p class="label">短期窗口</p><div>' + escapeHtml(snapshot.timeline || '') + '</div></section>',
              '</div>'
            ].join('');
          })
          .catch((error) => {
            root.className = 'card error';
            root.textContent = error && error.message ? error.message : '分享快照加载失败';
          });
      }
    </script>
  </body>
</html>`;

function createShareSnapshotsRouter() {
  const router = express.Router();
  const readSessionOwnerId = async (req) => {
    const cookie = req.get('Cookie') || '';
    const item = cookie.split(';').map((value) => value.trim()).find((value) => value.startsWith('yiming_session='));
    if (!item) return null;
    const token = decodeURIComponent(item.slice('yiming_session='.length));
    const resolved = usesPostgresAuth()
      ? await postgresAuthStore.resolveSession(token)
      : getAuthStore().resolveSession(token);
    return resolved?.user?.id || null;
  };
  const readOwnerId = async (req) => {
    const sessionOwnerId=await readSessionOwnerId(req);if(sessionOwnerId)return sessionOwnerId;
    const candidate=req.body?.ownerId||req.query?.ownerId;if(typeof candidate!=='string'||candidate.length<3)return null;
    const account=usesPostgresAuth()?await postgresAuthStore.findUserById(candidate):getAuthStore().findUserById(candidate);
    return account?null:candidate;
  };

  router.post('/anonymous-users', async (req, res, next) => {
    try {
    const id = createId('anon');
    const now = Date.now();
    const user = { id, createdAt: now, lastActiveAt: now };

    if (usesPostgres()) {
      await postgresShareStore.createAnonymousUser(user);
    } else {
      anonymousUsers.set(id, user);
      persistState();
    }
    res.status(201).json(user);
    } catch (error) {
      next(error);
    }
  });

  router.post('/share-snapshots', async (req, res, next) => {
    try {
    const { ownerId, threadId, snapshot } = req.body || {};

    if (
      typeof ownerId !== 'string' ||
      ownerId.trim().length === 0 ||
      typeof threadId !== 'string' ||
      threadId.trim().length === 0 ||
      !snapshot ||
      typeof snapshot !== 'object' ||
      Array.isArray(snapshot)
    ) {
      return res.status(400).json({ error: 'Invalid share snapshot payload' });
    }

    const hasOwner = usesPostgres()
      ? (await postgresShareStore.touchAnonymousUser(ownerId, Date.now())) || Boolean(usesPostgresAuth()
        ? await postgresAuthStore.findUserById(ownerId)
        : getAuthStore().findUserById(ownerId))
      : ownerExists(ownerId);
    if (!hasOwner) {
      return res.status(404).json({ error: 'Share owner not found' });
    }
    const sessionOwnerId=await readSessionOwnerId(req);
    const accountOwner=usesPostgresAuth()?await postgresAuthStore.findUserById(ownerId):getAuthStore().findUserById(ownerId);
    if(accountOwner&&sessionOwnerId!==ownerId)return res.status(401).json({error:'账号分享需要有效登录'});

    const owner = anonymousUsers.get(ownerId);
    if (!usesPostgres() && owner) {
      anonymousUsers.set(ownerId, { ...owner, lastActiveAt: Date.now() });
    }

    const id = createId('snapshot');
    const expiresInDays=[1,7,30].includes(Number(req.body?.expiresInDays))?Number(req.body.expiresInDays):7;
    const record = {
      id,
      ownerId,
      threadId,
      ...sanitizeSnapshot(snapshot),
      createdAt: Date.now(),
      expiresAt: Date.now()+expiresInDays*86_400_000,
    };

    if (usesPostgres()) {
      await postgresShareStore.createShareSnapshot(record);
    } else {
      shareSnapshots.set(id, record);
      persistState();
    }
    res.status(201).json({ id, sharePath: `/share/${id}`, expiresAt: record.expiresAt });
    } catch (error) {
      next(error);
    }
  });

  router.get('/share-snapshots', async (req, res, next) => {
    try {
      const ownerId = await readOwnerId(req);
      if (!ownerId) return res.status(401).json({ error: '分享所有者无效' });
      const rows = usesPostgres()
        ? await postgresShareStore.listShareSnapshots(ownerId)
        : Array.from(shareSnapshots.values())
            .filter((item) => item.ownerId === ownerId)
            .sort((a, b) => b.createdAt - a.createdAt)
            .slice(0, 100);
      res.json(rows.map(toPublicSnapshot));
    } catch (error) {
      next(error);
    }
  });

  router.patch('/share-snapshots/:snapshotId/expiry', async (req, res, next) => {
    try {
      const ownerId = await readOwnerId(req);
      if (!ownerId) return res.status(401).json({ error: '分享所有者无效' });
      const days = [1, 7, 30].includes(Number(req.body?.expiresInDays))
        ? Number(req.body.expiresInDays)
        : null;
      if (!days) return res.status(400).json({ error: '有效期只支持 1、7 或 30 天' });
      const expiresAt = Date.now() + days * 86_400_000;
      let snapshot;
      if (usesPostgres()) {
        snapshot = await postgresShareStore.updateShareSnapshotExpiry(req.params.snapshotId, ownerId, expiresAt);
      } else {
        const current = shareSnapshots.get(req.params.snapshotId);
        if (current?.ownerId === ownerId) {
          snapshot = { ...current, expiresAt };
          shareSnapshots.set(current.id, snapshot);
          persistState();
        }
      }
      if (!snapshot) return res.status(404).json({ error: '分享快照不存在' });
      res.json(toPublicSnapshot(snapshot));
    } catch (error) {
      next(error);
    }
  });

  router.delete('/share-snapshots/:snapshotId', async (req, res, next) => {
    try {
      const ownerId = await readOwnerId(req);
      if (!ownerId) return res.status(401).json({ error: '分享所有者无效' });
      let removed;
      if (usesPostgres()) {
        removed = await postgresShareStore.deleteShareSnapshot(req.params.snapshotId, ownerId);
      } else {
        const current = shareSnapshots.get(req.params.snapshotId);
        removed = Boolean(current && current.ownerId === ownerId && shareSnapshots.delete(req.params.snapshotId));
        if (removed) persistState();
      }
      if (!removed) return res.status(404).json({ error: '分享快照不存在' });
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  router.get('/share-snapshots/:snapshotId', async (req, res, next) => {
    try {
    const snapshot = usesPostgres()
      ? await postgresShareStore.getShareSnapshot(req.params.snapshotId)
      : shareSnapshots.get(req.params.snapshotId);

    if (!snapshot || isExpiredSnapshot(snapshot)) {
      return res.status(404).json({ error: 'Share snapshot not found' });
    }

    res.json(toPublicSnapshot(snapshot));
    } catch (error) {
      next(error);
    }
  });

  router.get('/share/:snapshotId', async (req, res, next) => {
    try {
    const snapshot = usesPostgres()
      ? await postgresShareStore.getShareSnapshot(req.params.snapshotId)
      : shareSnapshots.get(req.params.snapshotId);

    if (!snapshot || isExpiredSnapshot(snapshot)) {
      return res.status(404).type('html').send('<!doctype html><html lang="zh-CN"><body>分享快照不存在</body></html>');
    }

    res.status(200).type('html').send(buildShareShell(req.params.snapshotId));
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = { createShareSnapshotsRouter, migrateAnonymousOwnerToAccount };
