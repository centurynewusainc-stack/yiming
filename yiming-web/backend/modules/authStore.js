const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 天
const SCRYPT_KEYLEN = 64;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1 };

function getAuthStateFile() {
  return process.env.AUTH_STATE_FILE || path.join(dataDir, 'auth-state.json');
}

function getTempStateFile() {
  const stateFile = getAuthStateFile();
  const extension = path.extname(stateFile);
  const baseName = extension ? stateFile.slice(0, -extension.length) : stateFile;
  return `${baseName}.tmp${extension || '.json'}`;
}

function ensureDataDir() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

function createEmptyState() {
  return { users: [], sessions: [] };
}

function loadAuthState() {
  const stateFile = getAuthStateFile();
  ensureDataDir();

  if (!fs.existsSync(stateFile)) {
    return createEmptyState();
  }

  try {
    const raw = fs.readFileSync(stateFile, 'utf8');
    const parsed = JSON.parse(raw);

    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch (error) {
    console.error('Failed to load auth state, falling back to empty state:', error);
    return createEmptyState();
  }
}

function saveAuthState(state) {
  const stateFile = getAuthStateFile();
  const tempStateFile = getTempStateFile();
  ensureDataDir();
  const serialized = JSON.stringify(state, null, 2);

  fs.writeFileSync(tempStateFile, serialized, 'utf8');
  fs.renameSync(tempStateFile, stateFile);
}

const createId = (prefix) => `${prefix}_${Date.now()}_${crypto.randomBytes(5).toString('hex')}`;

const normalizeEmail = (value) =>
  typeof value === 'string' ? value.trim().toLowerCase() : '';

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const isValidPassword = (value) =>
  typeof value === 'string' && value.length >= 8 && value.length <= 72;

const hashPassword = (password, salt) =>
  crypto.scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_OPTIONS).toString('hex');

const verifyPassword = (password, salt, expectedHash) => {
  const actual = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
};

const toPublicUser = (user) => ({
  id: user.id,
  email: user.email,
  createdAt: user.createdAt,
  lastLoginAt: user.lastLoginAt,
  boundAnonymousOwnerIds: Array.isArray(user.boundAnonymousOwnerIds)
    ? [...user.boundAnonymousOwnerIds]
    : [],
});

class AuthStore {
  constructor() {
    const state = loadAuthState();
    this.users = new Map(state.users.map((user) => [user.id, user]));
    this.sessions = new Map(state.sessions.map((session) => [session.token, session]));
  }

  persist() {
    saveAuthState({
      users: Array.from(this.users.values()),
      sessions: Array.from(this.sessions.values()),
    });
  }

  findUserByEmail(email) {
    const normalized = normalizeEmail(email);
    if (!normalized) return undefined;
    return Array.from(this.users.values()).find((user) => user.email === normalized);
  }

  findUserById(id) {
    return typeof id === 'string' ? this.users.get(id) : undefined;
  }

  registerUser({ email, password }) {
    const normalizedEmail = normalizeEmail(email);
    if (!isValidEmail(normalizedEmail) || !isValidPassword(password)) return null;
    if (this.findUserByEmail(normalizedEmail)) return null;

    const salt = crypto.randomBytes(16).toString('hex');
    const now = Date.now();
    const user = {
      id: createId('user'),
      email: normalizedEmail,
      passwordHash: hashPassword(password, salt),
      salt,
      createdAt: now,
      lastLoginAt: now,
      boundAnonymousOwnerIds: [],
    };

    this.users.set(user.id, user);
    this.persist();
    return user;
  }

  verifyCredentials({ email, password }) {
    const user = this.findUserByEmail(email);
    if (!user || typeof password !== 'string') return null;
    if (!verifyPassword(password, user.salt, user.passwordHash)) return null;

    const next = { ...user, lastLoginAt: Date.now() };
    this.users.set(user.id, next);
    this.persist();
    return next;
  }

  createSession(userId) {
    const now = Date.now();
    const session = {
      token: crypto.randomBytes(24).toString('hex'),
      userId,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    };

    this.sessions.set(session.token, session);
    this.persist();
    return session;
  }

  resolveSession(token) {
    if (typeof token !== 'string' || token.trim().length === 0) return null;
    const session = this.sessions.get(token.trim());
    if (!session) return null;

    if (session.expiresAt <= Date.now()) {
      this.sessions.delete(session.token);
      this.persist();
      return null;
    }

    const user = this.findUserById(session.userId);
    return user ? { session, user } : null;
  }

  revokeSession(token) {
    if (typeof token !== 'string' || token.trim().length === 0) return false;
    const removed = this.sessions.delete(token.trim());
    if (removed) this.persist();
    return removed;
  }

  /** 记录匿名 owner 绑定留痕；幂等 */
  markAnonymousBound(userId, anonymousOwnerId) {
    const user = this.findUserById(userId);
    if (!user) return null;

    const bound = Array.isArray(user.boundAnonymousOwnerIds) ? user.boundAnonymousOwnerIds : [];
    if (!bound.includes(anonymousOwnerId)) {
      this.users.set(userId, { ...user, boundAnonymousOwnerIds: [...bound, anonymousOwnerId] });
      this.persist();
    }

    return this.findUserById(userId);
  }
}

let sharedAuthStore = null;

/** 模块级共享实例：auth 路由与 shareSnapshots owner 校验同源 */
function getAuthStore() {
  if (!sharedAuthStore) {
    sharedAuthStore = new AuthStore();
  }
  return sharedAuthStore;
}

module.exports = {
  AuthStore,
  getAuthStore,
  normalizeEmail,
  isValidEmail,
  isValidPassword,
  toPublicUser,
  SESSION_TTL_MS,
};
