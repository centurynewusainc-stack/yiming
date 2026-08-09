require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { closeDatabase, getPool, runMigrations } = require('../db');

const dataDir = path.join(__dirname, '..', 'data');
const shareStatePath = process.env.LEGACY_SHARE_STATE_FILE || path.join(dataDir, 'share-state.json');
const authStatePath = process.env.LEGACY_AUTH_STATE_FILE || path.join(dataDir, 'auth-state.json');

const readJson = (file, fallback) => {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
};

const asArray = (value) => (Array.isArray(value) ? value : []);
const json = (value) => JSON.stringify(value ?? {});

const importLegacyState = async () => {
  await runMigrations();
  const shareState = readJson(shareStatePath, {});
  const authState = readJson(authStatePath, {});
  const client = await getPool().connect();
  const counts = { users: 0, sessions: 0, anonymousUsers: 0, consultations: 0, snapshots: 0 };

  try {
    await client.query('BEGIN');

    for (const user of asArray(authState.users)) {
      if (!user?.id || !user?.email || !user?.passwordHash || !user?.salt) continue;
      await client.query(
        `INSERT INTO users (id, email, password_hash, password_salt, created_at, last_login_at, bound_anonymous_owner_ids)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           email = EXCLUDED.email,
           password_hash = EXCLUDED.password_hash,
           password_salt = EXCLUDED.password_salt,
           last_login_at = GREATEST(users.last_login_at, EXCLUDED.last_login_at),
           bound_anonymous_owner_ids = EXCLUDED.bound_anonymous_owner_ids`,
        [
          user.id,
          user.email,
          user.passwordHash,
          user.salt,
          Number(user.createdAt) || Date.now(),
          Number(user.lastLoginAt) || Date.now(),
          json(asArray(user.boundAnonymousOwnerIds)),
        ],
      );
      counts.users += 1;
    }

    for (const session of asArray(authState.sessions)) {
      if (!session?.token || !session?.userId) continue;
      await client.query(
        `INSERT INTO sessions (token, user_id, created_at, expires_at)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (token) DO UPDATE SET expires_at = EXCLUDED.expires_at`,
        [session.token, session.userId, Number(session.createdAt) || Date.now(), Number(session.expiresAt) || Date.now()],
      );
      counts.sessions += 1;
    }

    for (const user of asArray(shareState.anonymousUsers)) {
      if (!user?.id) continue;
      await client.query(
        `INSERT INTO anonymous_users (id, created_at, last_active_at)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO UPDATE SET last_active_at = GREATEST(anonymous_users.last_active_at, EXCLUDED.last_active_at)`,
        [user.id, Number(user.createdAt) || Date.now(), Number(user.lastActiveAt) || Date.now()],
      );
      counts.anonymousUsers += 1;
    }

    for (const record of asArray(shareState.consultationRecords)) {
      if (!record?.id || !record?.ownerId || !record?.threadId || !record?.method || !record?.category) continue;
      await client.query(
        `INSERT INTO consultation_records
           (id, owner_id, thread_id, method, category, preferred_style, title, summary, detail, is_unlocked, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, $12)
         ON CONFLICT (owner_id, thread_id) DO UPDATE SET
           method = EXCLUDED.method,
           category = EXCLUDED.category,
           preferred_style = EXCLUDED.preferred_style,
           title = EXCLUDED.title,
           summary = EXCLUDED.summary,
           detail = EXCLUDED.detail,
           is_unlocked = consultation_records.is_unlocked OR EXCLUDED.is_unlocked,
           updated_at = EXCLUDED.updated_at
         WHERE consultation_records.updated_at <= EXCLUDED.updated_at
           AND NOT (consultation_records.is_unlocked AND NOT EXCLUDED.is_unlocked)`,
        [
          record.id,
          record.ownerId,
          record.threadId,
          record.method,
          record.category,
          record.preferredStyle || null,
          record.title || '咨询记录',
          record.summary || '',
          json(record.detail),
          Boolean(record.isUnlocked),
          Number(record.createdAt) || Date.now(),
          Number(record.updatedAt) || Date.now(),
        ],
      );
      counts.consultations += 1;
    }

    for (const snapshot of asArray(shareState.shareSnapshots)) {
      if (!snapshot?.id || !snapshot?.ownerId || !snapshot?.threadId) continue;
      const { id, ownerId, threadId, createdAt, expiresAt, ...payload } = snapshot;
      await client.query(
        `INSERT INTO share_snapshots (id, owner_id, thread_id, payload, created_at, expires_at)
         VALUES ($1, $2, $3, $4::jsonb, $5, $6)
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, expires_at = EXCLUDED.expires_at`,
        [id, ownerId, threadId, json(payload), Number(createdAt) || Date.now(), expiresAt ?? null],
      );
      counts.snapshots += 1;
    }

    await client.query('COMMIT');
    return counts;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

importLegacyState()
  .then((counts) => console.log(`Imported legacy JSON state: ${JSON.stringify(counts)}`))
  .catch((error) => {
    console.error('Legacy JSON import failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => closeDatabase());
