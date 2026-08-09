const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const migrationsDir = path.join(__dirname, 'migrations');
let pool = null;

const getDatabaseUrl = () => (process.env.DATABASE_URL || '').trim();

const isPostgresConfigured = () => Boolean(getDatabaseUrl());

const getPool = () => {
  if (!isPostgresConfigured()) {
    throw new Error('DATABASE_URL is required for PostgreSQL operations');
  }
  if (!pool) {
    pool = new Pool({
      connectionString: getDatabaseUrl(),
      ssl: process.env.DATABASE_SSL === 'require' ? { rejectUnauthorized: false } : undefined,
      max: Number(process.env.DATABASE_POOL_MAX || 10),
    });
  }
  return pool;
};

const listMigrationFiles = () =>
  fs
    .readdirSync(migrationsDir)
    .filter((file) => /^\d+_.+\.sql$/.test(file))
    .sort();

const runMigrations = async () => {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query(
      'CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())',
    );
    const applied = await client.query('SELECT version FROM schema_migrations');
    const appliedVersions = new Set(applied.rows.map((row) => row.version));
    const executed = [];

    for (const file of listMigrationFiles()) {
      if (appliedVersions.has(file)) continue;
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
      executed.push(file);
    }

    await client.query('COMMIT');
    return executed;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

const closeDatabase = async () => {
  if (!pool) return;
  const current = pool;
  pool = null;
  await current.end();
};

module.exports = {
  closeDatabase,
  getPool,
  isPostgresConfigured,
  listMigrationFiles,
  runMigrations,
};
