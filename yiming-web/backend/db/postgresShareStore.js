const { getPool } = require('./index');

const toSnapshot = (row) => ({
  id: row.id,
  ownerId: row.owner_id,
  threadId: row.thread_id,
  ...row.payload,
  createdAt: Number(row.created_at),
  expiresAt: row.expires_at == null ? null : Number(row.expires_at),
});

const createAnonymousUser = async (user) => {
  await getPool().query(
    `INSERT INTO anonymous_users (id, created_at, last_active_at) VALUES ($1, $2, $3)`,
    [user.id, user.createdAt, user.lastActiveAt],
  );
  return user;
};

const touchAnonymousUser = async (id, lastActiveAt) => {
  const result = await getPool().query(
    `UPDATE anonymous_users SET last_active_at = GREATEST(last_active_at, $2) WHERE id = $1 RETURNING id`,
    [id, lastActiveAt],
  );
  return result.rows.length > 0;
};

const createShareSnapshot = async (snapshot) => {
  const { id, ownerId, threadId, createdAt, expiresAt, ...payload } = snapshot;
  await getPool().query(
    `INSERT INTO share_snapshots (id, owner_id, thread_id, payload, created_at, expires_at)
     VALUES ($1, $2, $3, $4::jsonb, $5, $6)`,
    [id, ownerId, threadId, JSON.stringify(payload), createdAt, expiresAt],
  );
  return snapshot;
};

const getShareSnapshot = async (id) => {
  const result = await getPool().query(`SELECT * FROM share_snapshots WHERE id = $1 AND (expires_at IS NULL OR expires_at > $2)`, [id, Date.now()]);
  return result.rows[0] ? toSnapshot(result.rows[0]) : null;
};

const listShareSnapshots = async (ownerId) => { const result=await getPool().query('SELECT * FROM share_snapshots WHERE owner_id=$1 ORDER BY created_at DESC LIMIT 100',[ownerId]);return result.rows.map(toSnapshot) };
const deleteShareSnapshot = async (id,ownerId) => { const result=await getPool().query('DELETE FROM share_snapshots WHERE id=$1 AND owner_id=$2',[id,ownerId]);return result.rowCount>0 };
const updateShareSnapshotExpiry = async (id,ownerId,expiresAt) => { const result=await getPool().query('UPDATE share_snapshots SET expires_at=$3 WHERE id=$1 AND owner_id=$2 RETURNING *',[id,ownerId,expiresAt]);return result.rows[0]?toSnapshot(result.rows[0]):null };

const migrateAnonymousOwnerToAccount = async (fromOwnerId, toOwnerId) => {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `UPDATE share_snapshots SET owner_id = $2 WHERE owner_id = $1`,
      [fromOwnerId, toOwnerId],
    );
    await client.query(`DELETE FROM anonymous_users WHERE id = $1`, [fromOwnerId]);
    await client.query('COMMIT');
    return result.rowCount;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  createAnonymousUser,
  createShareSnapshot,
  getShareSnapshot,
  listShareSnapshots,
  deleteShareSnapshot,
  updateShareSnapshotExpiry,
  migrateAnonymousOwnerToAccount,
  touchAnonymousUser,
};
