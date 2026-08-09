CREATE TABLE IF NOT EXISTS life_objects (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('event', 'decision', 'goal', 'outcome', 'reflection')),
  category TEXT CHECK (category IS NULL OR category IN ('relationship', 'career', 'wealth', 'family', 'fortune', 'dream')),
  title TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
  source TEXT NOT NULL DEFAULT 'user' CHECK (source IN ('user', 'consultation', 'import')),
  source_ref TEXT,
  sensitivity TEXT NOT NULL DEFAULT 'standard' CHECK (sensitivity IN ('standard', 'sensitive')),
  user_confirmed BOOLEAN NOT NULL DEFAULT TRUE,
  allow_context BOOLEAN NOT NULL DEFAULT FALSE,
  occurred_at BIGINT,
  valid_from BIGINT,
  valid_until BIGINT,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  CHECK (valid_from IS NULL OR valid_until IS NULL OR valid_until >= valid_from)
);

CREATE INDEX IF NOT EXISTS life_objects_owner_updated_idx
  ON life_objects(owner_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS life_objects_owner_context_idx
  ON life_objects(owner_id, allow_context, status, updated_at DESC);
