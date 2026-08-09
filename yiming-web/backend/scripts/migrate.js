require('dotenv').config();

const { closeDatabase, runMigrations } = require('../db');

runMigrations()
  .then((executed) => {
    console.log(executed.length ? `Applied migrations: ${executed.join(', ')}` : 'Database schema is up to date.');
  })
  .catch((error) => {
    console.error('Database migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => closeDatabase());
