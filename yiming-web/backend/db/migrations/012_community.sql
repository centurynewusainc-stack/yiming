CREATE TABLE IF NOT EXISTS community_topics (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_alias TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('relationships','career','wealth','family','wellbeing','general')),
  content_rating TEXT NOT NULL CHECK (content_rating IN ('general','sensitive')),
  status TEXT NOT NULL CHECK (status IN ('draft','pending_review','published','rejected','removed')),
  moderation_reason TEXT,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  published_at BIGINT
);
CREATE INDEX IF NOT EXISTS community_topics_owner_updated_idx ON community_topics(owner_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS community_topics_status_published_idx ON community_topics(status, published_at DESC);

CREATE TABLE IF NOT EXISTS community_reports (
  id TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL REFERENCES community_topics(id) ON DELETE CASCADE,
  reporter_owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (reason IN ('spam','privacy','harassment','misinformation','other')),
  detail TEXT,
  status TEXT NOT NULL CHECK (status IN ('open','resolved','dismissed')),
  created_at BIGINT NOT NULL,
  resolved_at BIGINT,
  UNIQUE (topic_id, reporter_owner_id, reason)
);
CREATE INDEX IF NOT EXISTS community_reports_status_created_idx ON community_reports(status, created_at);

CREATE TABLE IF NOT EXISTS community_blocks (
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_author_alias TEXT NOT NULL,
  created_at BIGINT NOT NULL,
  PRIMARY KEY (owner_id, blocked_author_alias)
);

CREATE TABLE IF NOT EXISTS community_moderation_actions (
  id TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL REFERENCES community_topics(id) ON DELETE CASCADE,
  moderator_owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  decision TEXT NOT NULL CHECK (decision IN ('publish','reject','remove','restore')),
  reason TEXT,
  created_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS community_moderation_topic_idx ON community_moderation_actions(topic_id, created_at DESC);

-- Rollback removes community content and moderation history; export first if retention is required.
-- DROP TABLE IF EXISTS community_moderation_actions;
-- DROP TABLE IF EXISTS community_blocks;
-- DROP TABLE IF EXISTS community_reports;
-- DROP TABLE IF EXISTS community_topics;
