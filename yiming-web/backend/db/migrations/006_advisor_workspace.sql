CREATE TABLE IF NOT EXISTS advisor_workspaces (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  category TEXT NOT NULL CHECK (category IN ('relationship','career','wealth','family','fortune','dream')),
  status TEXT NOT NULL CHECK (status IN ('active','completed','archived')),
  objective TEXT NOT NULL DEFAULT '',
  linked_goal_id TEXT,
  consultation_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  time_signal_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  risks JSONB NOT NULL DEFAULT '[]'::jsonb,
  actions JSONB NOT NULL DEFAULT '[]'::jsonb,
  review_due_at BIGINT,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS advisor_workspaces_owner_id_unique
  ON advisor_workspaces(owner_id, id);
CREATE INDEX IF NOT EXISTS advisor_workspaces_owner_status_updated_idx
  ON advisor_workspaces(owner_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS advisor_workspaces_review_due_idx
  ON advisor_workspaces(owner_id, review_due_at) WHERE status = 'active';

CREATE TABLE IF NOT EXISTS advisor_reviews (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES advisor_workspaces(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  outcome TEXT NOT NULL CHECK (char_length(outcome) BETWEEN 1 AND 2000),
  decision TEXT NOT NULL DEFAULT '',
  next_action TEXT NOT NULL DEFAULT '',
  created_at BIGINT NOT NULL,
  UNIQUE (owner_id, id)
);

CREATE INDEX IF NOT EXISTS advisor_reviews_workspace_created_idx
  ON advisor_reviews(workspace_id, created_at DESC);

-- Rollback:
-- DROP TABLE IF EXISTS advisor_reviews;
-- DROP TABLE IF EXISTS advisor_workspaces;
