ALTER TABLE advisor_workspaces
  ADD COLUMN IF NOT EXISTS experiments JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Decision experiments remain private and owner-scoped through advisor_workspaces.
-- ALTER TABLE advisor_workspaces DROP COLUMN IF EXISTS experiments;
