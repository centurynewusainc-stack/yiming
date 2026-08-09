CREATE TABLE IF NOT EXISTS audit_events (
  id BIGSERIAL PRIMARY KEY,
  owner_id TEXT NOT NULL,
  action TEXT NOT NULL,
  created_at BIGINT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS audit_events_owner_created_idx ON audit_events(owner_id, created_at DESC);
