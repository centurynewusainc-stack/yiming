import { afterEach, describe, expect, it } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { closeDatabase, isPostgresConfigured, listMigrationFiles } = require('./index')

const originalDatabaseUrl = process.env.DATABASE_URL;

afterEach(async () => {
  if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = originalDatabaseUrl;
  await closeDatabase();
});

describe('PostgreSQL migration infrastructure', () => {
  it('keeps PostgreSQL opt-in until DATABASE_URL is configured', () => {
    delete process.env.DATABASE_URL;
    expect(isPostgresConfigured()).toBe(false);

    process.env.DATABASE_URL = 'postgres://yiming:secret@localhost:5432/yiming';
    expect(isPostgresConfigured()).toBe(true);
  });

  it('discovers ordered SQL migrations', () => {
    expect(listMigrationFiles()).toEqual([
      '001_trusted_records.sql', '002_privacy_audit.sql', '003_life_model.sql',
      '004_time_engine.sql', '005_reminders.sql', '006_advisor_workspace.sql',
      '007_knowledge_catalog.sql', '008_knowledge_retrieval.sql', '009_knowledge_graph.sql',
      '010_orchestrator_runs.sql', '011_billing.sql', '012_community.sql',
      '013_governance.sql', '014_enterprise_tenancy.sql',
      '015_knowledge_text_imports.sql', '016_advisor_experiments.sql',
    ]);
  });
});
