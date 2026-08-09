const crypto = require('crypto');
const { getPool } = require('./index');

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const SCRYPT_KEYLEN = 64;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1 };
const createId = (prefix) => `${prefix}_${Date.now()}_${crypto.randomBytes(5).toString('hex')}`;
const normalizeEmail = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '');
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const isValidPassword = (value) => typeof value === 'string' && value.length >= 8 && value.length <= 72;
const hashPassword = (password, salt) => crypto.scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_OPTIONS).toString('hex');
const verifyPassword = (password, salt, expectedHash) => {
  const actual = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
};
const toUser = (row) => ({
  id: row.id, email: row.email, passwordHash: row.password_hash, salt: row.password_salt,
  createdAt: Number(row.created_at), lastLoginAt: Number(row.last_login_at),
  boundAnonymousOwnerIds: Array.isArray(row.bound_anonymous_owner_ids) ? row.bound_anonymous_owner_ids : [],
});

const findUserByEmail = async (email) => {
  const result = await getPool().query('SELECT * FROM users WHERE email = $1', [normalizeEmail(email)]);
  return result.rows[0] ? toUser(result.rows[0]) : undefined;
};
const findUserById = async (id) => {
  const result = await getPool().query('SELECT * FROM users WHERE id = $1', [id]);
  return result.rows[0] ? toUser(result.rows[0]) : undefined;
};
const registerUser = async ({ email, password }) => {
  const normalizedEmail = normalizeEmail(email);
  if (!isValidEmail(normalizedEmail) || !isValidPassword(password) || await findUserByEmail(normalizedEmail)) return null;
  const salt = crypto.randomBytes(16).toString('hex');
  const now = Date.now();
  const user = { id: createId('user'), email: normalizedEmail, passwordHash: hashPassword(password, salt), salt, createdAt: now, lastLoginAt: now, boundAnonymousOwnerIds: [] };
  await getPool().query(
    `INSERT INTO users (id,email,password_hash,password_salt,created_at,last_login_at,bound_anonymous_owner_ids) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)`,
    [user.id, user.email, user.passwordHash, user.salt, now, now, '[]'],
  );
  return user;
};
const verifyCredentials = async ({ email, password }) => {
  const user = await findUserByEmail(email);
  if (!user || typeof password !== 'string' || !verifyPassword(password, user.salt, user.passwordHash)) return null;
  const lastLoginAt = Date.now();
  await getPool().query('UPDATE users SET last_login_at = $2 WHERE id = $1', [user.id, lastLoginAt]);
  return { ...user, lastLoginAt };
};
const createSession = async (userId) => {
  const now = Date.now();
  const session = { token: crypto.randomBytes(24).toString('hex'), userId, createdAt: now, expiresAt: now + SESSION_TTL_MS };
  // 登录即轮换：旧会话失效，避免固定会话长期可用。
  await getPool().query('DELETE FROM sessions WHERE user_id=$1', [userId]);
  await getPool().query('INSERT INTO sessions (token,user_id,created_at,expires_at) VALUES ($1,$2,$3,$4)', [session.token, userId, now, session.expiresAt]);
  return session;
};
const resolveSession = async (token) => {
  if (typeof token !== 'string' || !token.trim()) return null;
  const result = await getPool().query(
    `SELECT s.token, s.user_id, s.created_at AS session_created_at, s.expires_at,
            u.id, u.email, u.password_hash, u.password_salt,
            u.created_at AS user_created_at, u.last_login_at, u.bound_anonymous_owner_ids
       FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = $1`,
    [token.trim()],
  );
  const row = result.rows[0];
  if (!row) return null;
  if (Number(row.expires_at) <= Date.now()) { await getPool().query('DELETE FROM sessions WHERE token=$1', [token.trim()]); return null; }
  return {
    session: { token: row.token, userId: row.user_id, createdAt: Number(row.session_created_at), expiresAt: Number(row.expires_at) },
    user: { ...toUser({ ...row, created_at: row.user_created_at }), createdAt: Number(row.user_created_at) },
  };
};
const revokeSession = async (token) => { if (typeof token !== 'string' || !token.trim()) return false; return (await getPool().query('DELETE FROM sessions WHERE token=$1', [token.trim()])).rowCount > 0; };
const markAnonymousBound = async (userId, anonymousOwnerId) => {
  const user = await findUserById(userId); if (!user) return null;
  const bound = user.boundAnonymousOwnerIds.includes(anonymousOwnerId) ? user.boundAnonymousOwnerIds : [...user.boundAnonymousOwnerIds, anonymousOwnerId];
  await getPool().query('UPDATE users SET bound_anonymous_owner_ids=$2::jsonb WHERE id=$1', [userId, JSON.stringify(bound)]);
  return { ...user, boundAnonymousOwnerIds: bound };
};

module.exports = { SESSION_TTL_MS, createSession, findUserByEmail, findUserById, isValidEmail, isValidPassword, markAnonymousBound, normalizeEmail, registerUser, resolveSession, revokeSession, verifyCredentials };
