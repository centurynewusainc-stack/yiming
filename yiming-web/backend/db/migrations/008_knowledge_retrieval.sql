CREATE TABLE IF NOT EXISTS knowledge_chunk_index (
  chunk_id TEXT NOT NULL,
  version TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  provider TEXT NOT NULL,
  external_ref TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'stale', 'deleted')),
  indexed_at BIGINT NOT NULL,
  PRIMARY KEY (chunk_id, version, provider)
);

CREATE TABLE IF NOT EXISTS knowledge_retrieval_runs (
  id TEXT PRIMARY KEY,
  owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  query_hash TEXT NOT NULL,
  method TEXT,
  mode TEXT NOT NULL,
  result_refs JSONB NOT NULL,
  latency_ms INTEGER NOT NULL,
  created_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS knowledge_citations (
  id TEXT PRIMARY KEY,
  retrieval_run_id TEXT NOT NULL REFERENCES knowledge_retrieval_runs(id) ON DELETE CASCADE,
  chunk_id TEXT NOT NULL,
  version TEXT NOT NULL,
  usage_location TEXT NOT NULL,
  score DOUBLE PRECISION NOT NULL,
  reason TEXT NOT NULL,
  created_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS knowledge_retrieval_runs_owner_created_idx
  ON knowledge_retrieval_runs(owner_id, created_at DESC);

CREATE INDEX IF NOT EXISTS knowledge_citations_chunk_idx
  ON knowledge_citations(chunk_id, version);
