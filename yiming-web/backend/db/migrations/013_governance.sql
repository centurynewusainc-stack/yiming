CREATE TABLE IF NOT EXISTS governance_artifacts (
  id TEXT PRIMARY KEY,
  artifact_type TEXT NOT NULL CHECK (artifact_type IN ('release','model','prompt','method_policy','knowledge_build','feature_flag')),
  name TEXT NOT NULL,
  version TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft','candidate','active','rolled_back','retired')),
  checksum TEXT,
  rollback_target_id TEXT REFERENCES governance_artifacts(id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at BIGINT NOT NULL,
  activated_at BIGINT,
  UNIQUE (artifact_type, name, version)
);
CREATE INDEX IF NOT EXISTS governance_artifacts_status_idx ON governance_artifacts(artifact_type, status, created_at DESC);

CREATE TABLE IF NOT EXISTS privacy_consents (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('essential_service','personalization','notifications','community','analytics')),
  policy_version TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('granted','withdrawn')),
  source TEXT NOT NULL CHECK (source IN ('web','import','support')),
  created_at BIGINT NOT NULL,
  UNIQUE (owner_id, purpose, policy_version, status)
);
CREATE INDEX IF NOT EXISTS privacy_consents_owner_created_idx ON privacy_consents(owner_id, created_at DESC);

CREATE TABLE IF NOT EXISTS operational_incidents (
  id TEXT PRIMARY KEY,
  severity TEXT NOT NULL CHECK (severity IN ('s0','s1','s2','s3')),
  status TEXT NOT NULL CHECK (status IN ('open','investigating','mitigated','resolved')),
  error_code TEXT NOT NULL,
  request_id TEXT,
  route TEXT,
  fingerprint TEXT NOT NULL,
  occurrence_count INTEGER NOT NULL DEFAULT 1 CHECK (occurrence_count > 0),
  first_seen_at BIGINT NOT NULL,
  last_seen_at BIGINT NOT NULL,
  resolution_note TEXT,
  resolved_by TEXT REFERENCES users(id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS operational_incidents_open_fingerprint_idx ON operational_incidents(fingerprint) WHERE status IN ('open','investigating');
CREATE INDEX IF NOT EXISTS operational_incidents_status_seen_idx ON operational_incidents(status, last_seen_at DESC);

CREATE TABLE IF NOT EXISTS data_retention_policies (
  data_class TEXT PRIMARY KEY,
  retention_days INTEGER CHECK (retention_days IS NULL OR retention_days > 0),
  deletion_mode TEXT NOT NULL CHECK (deletion_mode IN ('delete','anonymize','retain_legal')),
  legal_basis TEXT NOT NULL,
  policy_version TEXT NOT NULL,
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at BIGINT NOT NULL
);

INSERT INTO data_retention_policies (data_class,retention_days,deletion_mode,legal_basis,policy_version,updated_at) VALUES
  ('consultation_content', 365, 'delete', 'user_service', 'retention-v1', 0),
  ('share_snapshots', 30, 'delete', 'user_request', 'retention-v1', 0),
  ('community_content', 365, 'delete', 'community_service', 'retention-v1', 0),
  ('operational_logs', 90, 'delete', 'security_operations', 'retention-v1', 0),
  ('billing_records', NULL, 'retain_legal', 'financial_compliance', 'retention-v1', 0)
ON CONFLICT (data_class) DO NOTHING;

-- Rollback requires exporting incident, consent, release and retention evidence first.
-- DROP TABLE IF EXISTS data_retention_policies;
-- DROP TABLE IF EXISTS operational_incidents;
-- DROP TABLE IF EXISTS privacy_consents;
-- DROP TABLE IF EXISTS governance_artifacts;
