const { getPool } = require('./index');

const toRecord = (row) => ({
  id: row.id,
  ownerId: row.owner_id,
  threadId: row.thread_id,
  method: row.method,
  category: row.category,
  ...(row.preferred_style ? { preferredStyle: row.preferred_style } : {}),
  title: row.title,
  summary: row.summary,
  detail: row.detail,
  isUnlocked: row.is_unlocked,
  createdAt: Number(row.created_at),
  updatedAt: Number(row.updated_at),
});

const getConsultationRecord = async (ownerId, threadId) => {
  const result = await getPool().query(
    `SELECT * FROM consultation_records WHERE owner_id = $1 AND thread_id = $2`,
    [ownerId, threadId],
  );
  return result.rows[0] ? toRecord(result.rows[0]) : null;
};

const listConsultationRecords = async (ownerId) => {
  const result = await getPool().query(
    `SELECT * FROM consultation_records WHERE owner_id = $1 ORDER BY updated_at DESC`,
    [ownerId],
  );
  return result.rows.map(toRecord);
};

/**
 * 原子 upsert：较旧版本和“已解锁 → 锁定”回放均不会覆盖既有记录。
 * 返回实际保留的记录，以便调用方与 JSON 路径保持相同响应语义。
 */
const upsertConsultationRecord = async (record) => {
  const result = await getPool().query(
    `INSERT INTO consultation_records
       (id, owner_id, thread_id, method, category, preferred_style, title, summary, detail, is_unlocked, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, $12)
     ON CONFLICT (owner_id, thread_id) DO UPDATE SET
       method = EXCLUDED.method,
       category = EXCLUDED.category,
       preferred_style = COALESCE(EXCLUDED.preferred_style, consultation_records.preferred_style),
       title = EXCLUDED.title,
       summary = EXCLUDED.summary,
       detail = EXCLUDED.detail,
       is_unlocked = consultation_records.is_unlocked OR EXCLUDED.is_unlocked,
       updated_at = EXCLUDED.updated_at
     WHERE consultation_records.updated_at <= EXCLUDED.updated_at
       AND NOT (consultation_records.is_unlocked AND NOT EXCLUDED.is_unlocked)
     RETURNING *`,
    [
      record.id,
      record.ownerId,
      record.threadId,
      record.method,
      record.category,
      record.preferredStyle || null,
      record.title,
      record.summary,
      JSON.stringify(record.detail),
      record.isUnlocked,
      record.createdAt,
      record.updatedAt,
    ],
  );

  if (result.rows[0]) return toRecord(result.rows[0]);
  return getConsultationRecord(record.ownerId, record.threadId);
};

/** 匿名绑定时按 thread 合并；账号侧较新版本优先，删除匿名侧旧行。 */
const migrateConsultationRecordsOwner = async (fromOwnerId, toOwnerId) => {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const source = await client.query(`SELECT * FROM consultation_records WHERE owner_id = $1`, [fromOwnerId]);
    let migrated = 0;

    for (const row of source.rows) {
      const record = toRecord(row);
      const target = await client.query(
        `SELECT * FROM consultation_records WHERE owner_id = $1 AND thread_id = $2 FOR UPDATE`,
        [toOwnerId, record.threadId],
      );

      // No target row: moving the source row preserves its primary key and avoids a duplicate-id insert.
      if (!target.rows[0]) {
        await client.query(`UPDATE consultation_records SET owner_id = $2 WHERE id = $1`, [record.id, toOwnerId]);
        migrated += 1;
        continue;
      }

      const targetRecord = toRecord(target.rows[0]);
      const sourceWins =
        record.updatedAt > targetRecord.updatedAt &&
        !(targetRecord.isUnlocked && !record.isUnlocked);
      if (sourceWins) {
        await client.query(
          `UPDATE consultation_records SET method=$2, category=$3,
             preferred_style=COALESCE($4, preferred_style), title=$5, summary=$6, detail=$7::jsonb,
             is_unlocked=is_unlocked OR $8, updated_at=$9 WHERE id=$1`,
          [targetRecord.id, record.method, record.category,
            record.preferredStyle || null, record.title, record.summary, JSON.stringify(record.detail),
            record.isUnlocked, record.updatedAt],
        );
        migrated += 1;
      }
      await client.query(`DELETE FROM consultation_records WHERE id = $1`, [record.id]);
    }

    await client.query(`DELETE FROM consultation_records WHERE owner_id = $1`, [fromOwnerId]);
    await client.query('COMMIT');
    return migrated;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  getConsultationRecord,
  listConsultationRecords,
  migrateConsultationRecordsOwner,
  upsertConsultationRecord,
};
