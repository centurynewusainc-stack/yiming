CREATE TABLE IF NOT EXISTS knowledge_books (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  aliases JSONB NOT NULL DEFAULT '[]'::jsonb,
  domains JSONB NOT NULL DEFAULT '[]'::jsonb,
  work_status TEXT NOT NULL,
  review_status TEXT NOT NULL CHECK (review_status IN ('draft', 'reference_only', 'reviewed', 'published', 'retired')),
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS knowledge_editions (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES knowledge_books(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  publisher TEXT,
  publication_year INTEGER,
  source_uri TEXT,
  license_status TEXT NOT NULL,
  ingest_allowed BOOLEAN NOT NULL DEFAULT FALSE,
  review_status TEXT NOT NULL CHECK (review_status IN ('draft', 'reference_only', 'reviewed', 'published', 'retired')),
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS knowledge_chapters (
  id TEXT PRIMARY KEY,
  edition_id TEXT NOT NULL REFERENCES knowledge_editions(id) ON DELETE CASCADE,
  locator TEXT NOT NULL,
  title TEXT,
  sequence INTEGER NOT NULL,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  UNIQUE (edition_id, locator)
);

CREATE TABLE IF NOT EXISTS knowledge_passages (
  id TEXT PRIMARY KEY,
  chapter_id TEXT NOT NULL REFERENCES knowledge_chapters(id) ON DELETE CASCADE,
  passage_key TEXT NOT NULL,
  original_text TEXT,
  translation TEXT,
  modern_explanation TEXT,
  applicability TEXT NOT NULL DEFAULT '',
  conflict_notes TEXT NOT NULL DEFAULT '',
  content_hash TEXT NOT NULL,
  license_status TEXT NOT NULL,
  review_status TEXT NOT NULL CHECK (review_status IN ('draft', 'reference_only', 'reviewed', 'published', 'retired')),
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  UNIQUE (chapter_id, passage_key)
);

CREATE TABLE IF NOT EXISTS knowledge_topics (
  id TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  domain TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  content_layer TEXT NOT NULL CHECK (content_layer IN ('original', 'translation', 'modern-explanation', 'mixed')),
  license_status TEXT NOT NULL,
  review_status TEXT NOT NULL CHECK (review_status IN ('draft', 'reference_only', 'reviewed', 'published', 'retired')),
  source_path TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'retired')),
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS knowledge_topic_sources (
  topic_id TEXT NOT NULL REFERENCES knowledge_topics(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES knowledge_books(id) ON DELETE RESTRICT,
  edition_id TEXT REFERENCES knowledge_editions(id) ON DELETE RESTRICT,
  passage_id TEXT REFERENCES knowledge_passages(id) ON DELETE RESTRICT,
  relation TEXT NOT NULL CHECK (relation IN ('reference', 'quotation', 'translation', 'interpretation', 'conflict')),
  PRIMARY KEY (topic_id, book_id, relation)
);

CREATE TABLE IF NOT EXISTS knowledge_catalog_builds (
  id TEXT PRIMARY KEY,
  schema_version INTEGER NOT NULL,
  manifest JSONB NOT NULL,
  created_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS knowledge_topics_domain_status_idx
  ON knowledge_topics(domain, review_status, status);

CREATE INDEX IF NOT EXISTS knowledge_passages_review_idx
  ON knowledge_passages(review_status, license_status);
