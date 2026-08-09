CREATE TABLE IF NOT EXISTS knowledge_text_imports (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  book_id TEXT NOT NULL,
  edition_label TEXT NOT NULL,
  domain TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_label TEXT NOT NULL,
  rights_basis TEXT NOT NULL CHECK (rights_basis IN ('public_domain_verified','licensed','user_provided_review_required')),
  source_format TEXT NOT NULL CHECK (source_format IN ('plain_text','markdown')),
  original_text TEXT NOT NULL,
  segments JSONB NOT NULL DEFAULT '[]'::jsonb,
  suggestions JSONB NOT NULL DEFAULT '[]'::jsonb,
  processed_segments JSONB NOT NULL DEFAULT '[]'::jsonb,
  applied_corrections JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('draft','correction_ready','reviewed','rejected')),
  content_hash TEXT NOT NULL,
  correction_model_id TEXT,
  prompt_version TEXT,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS knowledge_text_imports_updated_idx ON knowledge_text_imports(updated_at DESC);

-- Uploaded text is staging material. It is never inserted into reviewed knowledge passages by this migration.
-- DROP TABLE IF EXISTS knowledge_text_imports;
