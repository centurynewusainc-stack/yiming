CREATE TABLE IF NOT EXISTS knowledge_graph_sources (
  id TEXT PRIMARY KEY,
  source_type TEXT NOT NULL CHECK (source_type IN ('reviewed_topic', 'curated_schema')),
  source_ref TEXT NOT NULL,
  version TEXT NOT NULL,
  weight DOUBLE PRECISION NOT NULL CHECK (weight >= 0 AND weight <= 1),
  review_status TEXT NOT NULL CHECK (review_status IN ('draft', 'reviewed', 'published', 'retired')),
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  UNIQUE (source_type, source_ref, version)
);

CREATE TABLE IF NOT EXISTS knowledge_graph_entities (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('method', 'topic', 'program_signal')),
  label TEXT NOT NULL,
  domain TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  version TEXT NOT NULL,
  review_status TEXT NOT NULL CHECK (review_status IN ('draft', 'reviewed', 'published', 'retired')),
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS knowledge_graph_claims (
  id TEXT PRIMARY KEY,
  statement TEXT NOT NULL,
  source_id TEXT NOT NULL REFERENCES knowledge_graph_sources(id) ON DELETE RESTRICT,
  confidence DOUBLE PRECISION NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  conflict_group TEXT,
  version TEXT NOT NULL,
  review_status TEXT NOT NULL CHECK (review_status IN ('draft', 'reviewed', 'published', 'retired')),
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS knowledge_graph_relations (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES knowledge_graph_entities(id) ON DELETE CASCADE,
  predicate TEXT NOT NULL CHECK (predicate IN ('HAS_TOPIC', 'EXPLAINED_BY', 'RELATED_TO')),
  object_id TEXT NOT NULL REFERENCES knowledge_graph_entities(id) ON DELETE CASCADE,
  claim_id TEXT NOT NULL REFERENCES knowledge_graph_claims(id) ON DELETE RESTRICT,
  weight DOUBLE PRECISION NOT NULL CHECK (weight >= 0 AND weight <= 1),
  version TEXT NOT NULL,
  review_status TEXT NOT NULL CHECK (review_status IN ('draft', 'reviewed', 'published', 'retired')),
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  UNIQUE (subject_id, predicate, object_id, version),
  CHECK (subject_id <> object_id)
);

CREATE TABLE IF NOT EXISTS knowledge_graph_builds (
  id TEXT PRIMARY KEY,
  schema_version INTEGER NOT NULL,
  manifest JSONB NOT NULL,
  created_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS knowledge_graph_entities_lookup_idx
  ON knowledge_graph_entities(entity_type, domain, review_status);

CREATE INDEX IF NOT EXISTS knowledge_graph_relations_subject_idx
  ON knowledge_graph_relations(subject_id, review_status);

CREATE INDEX IF NOT EXISTS knowledge_graph_relations_object_idx
  ON knowledge_graph_relations(object_id, review_status);

CREATE INDEX IF NOT EXISTS knowledge_graph_claims_conflict_idx
  ON knowledge_graph_claims(conflict_group) WHERE conflict_group IS NOT NULL;
