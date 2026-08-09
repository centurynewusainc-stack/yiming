const crypto = require('crypto');
const { getPool } = require('../../db');

const listEntitlements = async (ownerId, now = Date.now()) => {
  const grants = await getPool().query(`SELECT g.*, COALESCE(SUM(u.quantity),0)::int AS used FROM entitlement_grants g LEFT JOIN entitlement_usage u ON u.grant_id=g.id WHERE g.owner_id=$1 AND g.revoked_at IS NULL AND g.starts_at<=$2 AND (g.ends_at IS NULL OR g.ends_at>$2) GROUP BY g.id ORDER BY g.ends_at NULLS LAST, g.created_at`, [ownerId, now]);
  return grants.rows.map((row) => ({ id: row.id, feature: row.feature, sourceType: row.source_type, quantity: row.quantity, used: Number(row.used), remaining: row.quantity === null ? null : Math.max(0, Number(row.quantity)-Number(row.used)), startsAt: Number(row.starts_at), ...(row.ends_at ? { endsAt: Number(row.ends_at) } : {}) }));
};
const consumeEntitlement = async ({ ownerId, feature, usageKey, referenceId, quantity = 1 }) => {
  const client = await getPool().connect(); const now = Date.now();
  try { await client.query('BEGIN'); const replay = await client.query('SELECT id,grant_id FROM entitlement_usage WHERE owner_id=$1 AND feature=$2 AND usage_key=$3', [ownerId,feature,usageKey]); if (replay.rowCount) { await client.query('COMMIT'); return { consumed: true, replay: true, usageId: replay.rows[0].id }; }
    const grants = await client.query(`SELECT g.*, COALESCE((SELECT SUM(u.quantity) FROM entitlement_usage u WHERE u.grant_id=g.id),0)::int AS used FROM entitlement_grants g WHERE g.owner_id=$1 AND g.feature=$2 AND g.revoked_at IS NULL AND g.starts_at<=$3 AND (g.ends_at IS NULL OR g.ends_at>$3) AND (g.quantity IS NULL OR COALESCE((SELECT SUM(u.quantity) FROM entitlement_usage u WHERE u.grant_id=g.id),0)+$4<=g.quantity) ORDER BY g.ends_at NULLS LAST,g.created_at FOR UPDATE OF g SKIP LOCKED LIMIT 1`, [ownerId,feature,now,quantity]);
    if (!grants.rowCount) { await client.query('ROLLBACK'); return { consumed: false, reason: 'insufficient_entitlement' }; }
    const usageId=`usage_${crypto.randomBytes(12).toString('hex')}`; await client.query('INSERT INTO entitlement_usage (id,owner_id,feature,grant_id,usage_key,quantity,reference_id,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [usageId,ownerId,feature,grants.rows[0].id,usageKey,quantity,referenceId||null,now]); await client.query('COMMIT'); return { consumed:true,replay:false,usageId };
  } catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
};
module.exports={consumeEntitlement,listEntitlements};
