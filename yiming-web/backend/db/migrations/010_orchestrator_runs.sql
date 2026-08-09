CREATE TABLE IF NOT EXISTS orchestrator_runs (
  id TEXT PRIMARY KEY,
  owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  request_hash TEXT NOT NULL,
  task_type TEXT NOT NULL CHECK (task_type IN ('consultation_report')),
  method TEXT NOT NULL CHECK (method IN ('bazi','liuyao','qimen','zhougong','palmistry')),
  policy_version TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('running','completed','degraded','failed','budget_rejected')),
  model_id TEXT,
  fallback_model_id TEXT,
  evidence_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
  step_trace JSONB NOT NULL DEFAULT '[]'::jsonb,
  input_tokens INTEGER CHECK (input_tokens IS NULL OR input_tokens >= 0),
  output_tokens INTEGER CHECK (output_tokens IS NULL OR output_tokens >= 0),
  estimated_cost_micros BIGINT CHECK (estimated_cost_micros IS NULL OR estimated_cost_micros >= 0),
  latency_ms INTEGER CHECK (latency_ms IS NULL OR latency_ms >= 0),
  output_hash TEXT,
  error_code TEXT,
  created_at BIGINT NOT NULL,
  completed_at BIGINT
);

CREATE INDEX IF NOT EXISTS orchestrator_runs_owner_created_idx
  ON orchestrator_runs(owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orchestrator_runs_status_created_idx
  ON orchestrator_runs(status, created_at DESC);
CREATE INDEX IF NOT EXISTS orchestrator_runs_request_hash_idx
  ON orchestrator_runs(request_hash, created_at DESC);

CREATE TABLE IF NOT EXISTS orchestrator_step_events (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES orchestrator_runs(id) ON DELETE CASCADE,
  step TEXT NOT NULL CHECK (step IN ('calculate','retrieve','memory','graph','generate','quality')),
  status TEXT NOT NULL CHECK (status IN ('completed','skipped','degraded','failed')),
  evidence_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
  latency_ms INTEGER NOT NULL CHECK (latency_ms >= 0),
  error_code TEXT,
  created_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS orchestrator_step_events_run_idx
  ON orchestrator_step_events(run_id, created_at ASC);

-- Rollback:
-- DROP TABLE IF EXISTS orchestrator_step_events;
-- DROP TABLE IF EXISTS orchestrator_runs;
