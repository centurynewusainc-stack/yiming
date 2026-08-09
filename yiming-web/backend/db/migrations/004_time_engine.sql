CREATE TABLE IF NOT EXISTS time_signals (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  time_window TEXT NOT NULL CHECK (time_window IN ('today', '7d', '30d', '90d', 'year')),
  signal_type TEXT NOT NULL CHECK (signal_type IN ('opportunity', 'risk', 'observation', 'action')),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  starts_at BIGINT NOT NULL,
  ends_at BIGINT NOT NULL,
  evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
  generated_at BIGINT NOT NULL,
  policy_version TEXT NOT NULL,
  source_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'dismissed', 'invalidated')),
  updated_at BIGINT NOT NULL,
  CHECK (ends_at > starts_at),
  UNIQUE (owner_id, source_hash)
);

CREATE INDEX IF NOT EXISTS time_signals_owner_active_idx
  ON time_signals(owner_id, status, starts_at, ends_at);

CREATE INDEX IF NOT EXISTS time_signals_expiry_idx
  ON time_signals(status, ends_at) WHERE status = 'active';
