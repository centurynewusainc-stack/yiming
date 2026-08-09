const { spawnSync } = require('child_process');
const path = require('path');

const databaseUrl = process.env.DATABASE_URL;
const source = process.argv[2];
if (!databaseUrl || !source || process.env.CONFIRM_DATABASE_RESTORE !== 'yes') {
  console.error('Usage: CONFIRM_DATABASE_RESTORE=yes DATABASE_URL=... npm run db:restore -- /absolute/path/yiming.backup');
  process.exit(1);
}
const result = spawnSync('pg_restore', ['--clean', '--if-exists', '--no-owner', '--dbname', databaseUrl, path.resolve(source)], { stdio: 'inherit' });
process.exit(result.status ?? 1);
