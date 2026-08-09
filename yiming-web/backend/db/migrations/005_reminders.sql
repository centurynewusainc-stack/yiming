CREATE TABLE IF NOT EXISTS time_preferences (
  owner_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  frequency TEXT NOT NULL DEFAULT 'weekly' CHECK (frequency IN ('off', 'stage', 'weekly', 'daily')),
  notifications_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  quiet_start SMALLINT NOT NULL DEFAULT 22 CHECK (quiet_start BETWEEN 0 AND 23),
  quiet_end SMALLINT NOT NULL DEFAULT 8 CHECK (quiet_end BETWEEN 0 AND 23),
  timezone TEXT NOT NULL DEFAULT 'Asia/Shanghai',
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS time_signal_feedback (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  signal_id TEXT REFERENCES time_signals(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (action IN ('opened', 'snoozed', 'completed', 'helpful', 'not_helpful')),
  created_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS time_signal_feedback_owner_created_idx
  ON time_signal_feedback(owner_id, created_at DESC);
