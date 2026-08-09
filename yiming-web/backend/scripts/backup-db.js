const { spawnSync } = require('child_process');
const path = require('path');

const databaseUrl = process.env.DATABASE_URL;
const target = process.argv[2];
if (!databaseUrl || !target) {
  console.error('Usage: DATABASE_URL=... npm run db:backup -- /absolute/path/yiming.backup');
  process.exit(1);
}
const result = spawnSync('pg_dump', ['--format=custom', '--file', path.resolve(target), databaseUrl], { stdio: 'inherit' });
process.exit(result.status ?? 1);
