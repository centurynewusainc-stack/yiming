CREATE TABLE IF NOT EXISTS enterprise_tenants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  region TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft','active','suspended','closed')),
  policy_version TEXT NOT NULL,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS enterprise_memberships (
  tenant_id TEXT NOT NULL REFERENCES enterprise_tenants(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner','admin','member')),
  status TEXT NOT NULL CHECK (status IN ('invited','active','suspended','revoked')),
  joined_at BIGINT,
  created_at BIGINT NOT NULL,
  PRIMARY KEY (tenant_id, user_id)
);
CREATE INDEX IF NOT EXISTS enterprise_memberships_user_idx ON enterprise_memberships(user_id, status);

CREATE TABLE IF NOT EXISTS enterprise_consents (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES enterprise_tenants(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('employee_growth_advisor','anonymous_team_aggregate')),
  policy_version TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('granted','withdrawn')),
  created_at BIGINT NOT NULL,
  UNIQUE (tenant_id, user_id, purpose, policy_version, status)
);
CREATE INDEX IF NOT EXISTS enterprise_consents_user_idx ON enterprise_consents(user_id, tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS enterprise_growth_workspaces (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES enterprise_tenants(id) ON DELETE CASCADE,
  owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  objective TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active','completed','archived')),
  reflection JSONB NOT NULL DEFAULT '{}'::jsonb,
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private')),
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  UNIQUE (tenant_id, owner_user_id, id)
);
CREATE INDEX IF NOT EXISTS enterprise_growth_owner_idx ON enterprise_growth_workspaces(tenant_id, owner_user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS enterprise_audit_events (
  id BIGSERIAL PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES enterprise_tenants(id) ON DELETE CASCADE,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  subject_type TEXT NOT NULL,
  subject_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS enterprise_audit_tenant_created_idx ON enterprise_audit_events(tenant_id, created_at DESC);

-- No foreign key may connect enterprise workspaces to personal consultation, birth, memory or destiny tables.
-- Rollback requires tenant-level export and customer authorization.
-- DROP TABLE IF EXISTS enterprise_audit_events;
-- DROP TABLE IF EXISTS enterprise_growth_workspaces;
-- DROP TABLE IF EXISTS enterprise_consents;
-- DROP TABLE IF EXISTS enterprise_memberships;
-- DROP TABLE IF EXISTS enterprise_tenants;
