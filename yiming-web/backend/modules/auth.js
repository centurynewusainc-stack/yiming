const express = require('express');
const {
  getAuthStore,
  isValidEmail,
  isValidPassword,
  normalizeEmail,
  toPublicUser,
} = require('./authStore');
const postgresAuthStore = require('../db/postgresAuthStore');
const { migrateConsultationRecordsOwner } = require('./consultationSync');
const { migrateAnonymousOwnerToAccount } = require('./shareSnapshots');

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

const extractBearerToken = (req) => {
  const header = req.get('Authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (match) return match[1].trim();
  const cookie = req.get('Cookie') || '';
  const session = cookie.split(';').map((item) => item.trim()).find((item) => item.startsWith('yiming_session='));
  return session ? decodeURIComponent(session.slice('yiming_session='.length)) : '';
};

const setSessionCookie = (res, token, expiresAt) => {
  const maxAge = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
  res.cookie('yiming_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: maxAge * 1000,
    path: '/api',
  });
};

const clearSessionCookie = (res) => res.clearCookie('yiming_session', {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/api',
});

// DATA_STORE is the production switch; the granular flag keeps staged rollout reversible.
const usesPostgres = () => process.env.DATA_STORE === 'postgres' || process.env.AUTH_STORE === 'postgres';
const getActiveAuthStore = () => (usesPostgres() ? postgresAuthStore : getAuthStore());

const INVALID_CREDENTIALS_MESSAGE = '邮箱或密码不正确';
const loginAttempts = new Map();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = Number(process.env.AUTH_MAX_ATTEMPTS || 10);
const loginRateLimit = (req, res, next) => {
  const key = `${req.ip}:${String(req.body?.email || '').trim().toLowerCase()}`;
  const now = Date.now();
  const recent = (loginAttempts.get(key) || []).filter((at) => now - at < LOGIN_WINDOW_MS);
  if (recent.length >= LOGIN_MAX_ATTEMPTS) return res.status(429).json({ error: '尝试次数过多，请稍后再试' });
  recent.push(now); loginAttempts.set(key, recent); next();
};

function createAuthRouter() {
  const router = express.Router();
  const authStore = getActiveAuthStore();

  /** Bearer 鉴权；失败时按 401 响应并返回 null */
  const requireAuth = async (req, res) => {
    const token = extractBearerToken(req);
    const resolved = await authStore.resolveSession(token);

    if (!resolved) {
      res.status(401).json({ error: '登录状态已失效，请重新登录' });
      return null;
    }

    return { ...resolved, token };
  };

  /** 绑定匿名 owner 数据到账号；幂等 */
  const bindAnonymousOwner = async (user, anonymousOwnerId) => {
    if (!isNonEmptyString(anonymousOwnerId)) {
      return { status: 400, body: { error: 'anonymousOwnerId 不能为空' } };
    }

    const normalizedAnonId = anonymousOwnerId.trim();
    if (normalizedAnonId === user.id) {
      return { status: 400, body: { error: 'anonymousOwnerId 不能是账号本身' } };
    }

    const migratedConsultations = await migrateConsultationRecordsOwner(normalizedAnonId, user.id);
    const migratedSnapshots = await migrateAnonymousOwnerToAccount(normalizedAnonId, user.id);
    const nextUser = (await authStore.markAnonymousBound(user.id, normalizedAnonId)) || user;

    return {
      status: 200,
      body: {
        success: true,
        migratedConsultations,
        migratedSnapshots,
        user: toPublicUser(nextUser),
      },
    };
  };

  router.post('/auth/register', loginRateLimit, async (req, res, next) => {
    try {
    const { email, password, anonymousOwnerId } = req.body || {};

    if (!isValidEmail(normalizeEmail(email))) {
      return res.status(400).json({ error: '邮箱格式不正确' });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({ error: '密码长度须为 8-72 位' });
    }

    if (await authStore.findUserByEmail(email)) {
      return res.status(409).json({ error: '该邮箱已注册，请直接登录' });
    }

    const user = await authStore.registerUser({ email, password });
    if (!user) {
      return res.status(400).json({ error: '注册失败，请检查输入' });
    }

    const session = await authStore.createSession(user.id);

    let boundUser = user;
    let bindResult = null;
    if (isNonEmptyString(anonymousOwnerId)) {
      bindResult = await bindAnonymousOwner(user, anonymousOwnerId);
      if (bindResult.status === 200 && bindResult.body.user) {
        boundUser = bindResult.body.user;
      }
    }

    setSessionCookie(res, session.token, session.expiresAt);
    res.status(201).json({
      user: toPublicUser(boundUser),
      expiresAt: session.expiresAt,
      ...(bindResult && bindResult.status === 200
        ? {
            migratedConsultations: bindResult.body.migratedConsultations,
            migratedSnapshots: bindResult.body.migratedSnapshots,
          }
        : {}),
    });
    } catch (error) {
      next(error);
    }
  });

  router.post('/auth/login', loginRateLimit, async (req, res, next) => {
    try {
    const { email, password, anonymousOwnerId } = req.body || {};

    if (!isValidEmail(normalizeEmail(email)) || !isNonEmptyString(password)) {
      return res.status(401).json({ error: INVALID_CREDENTIALS_MESSAGE });
    }

    const user = await authStore.verifyCredentials({ email, password });
    if (!user) {
      return res.status(401).json({ error: INVALID_CREDENTIALS_MESSAGE });
    }

    const session = await authStore.createSession(user.id);

    let boundUser = user;
    let bindResult = null;
    if (isNonEmptyString(anonymousOwnerId)) {
      bindResult = await bindAnonymousOwner(user, anonymousOwnerId);
      if (bindResult.status === 200 && bindResult.body.user) {
        boundUser = bindResult.body.user;
      }
    }

    setSessionCookie(res, session.token, session.expiresAt);
    res.status(200).json({
      user: toPublicUser(boundUser),
      expiresAt: session.expiresAt,
      ...(bindResult && bindResult.status === 200
        ? {
            migratedConsultations: bindResult.body.migratedConsultations,
            migratedSnapshots: bindResult.body.migratedSnapshots,
          }
        : {}),
    });
    } catch (error) {
      next(error);
    }
  });

  router.post('/auth/logout', async (req, res, next) => {
    try {
    const token = extractBearerToken(req);
    if (token) {
      await authStore.revokeSession(token);
    }
    clearSessionCookie(res);
    // 幂等：无 token 或 token 已失效同样视为已登出
    res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  router.get('/auth/me', async (req, res, next) => {
    try {
    const auth = await requireAuth(req, res);
    if (!auth) return;

    res.json({ user: toPublicUser(auth.user) });
    } catch (error) {
      next(error);
    }
  });

  router.post('/auth/bind-anonymous', async (req, res, next) => {
    try {
    const auth = await requireAuth(req, res);
    if (!auth) return;

    const { anonymousOwnerId } = req.body || {};
    const result = await bindAnonymousOwner(auth.user, anonymousOwnerId);
    res.status(result.status).json(result.body);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = { createAuthRouter };
