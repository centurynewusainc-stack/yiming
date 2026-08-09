CREATE TABLE IF NOT EXISTS billing_orders (
  id TEXT PRIMARY KEY,
  owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  product_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_order_id TEXT,
  currency TEXT NOT NULL CHECK (currency IN ('CNY')),
  amount_minor INTEGER NOT NULL CHECK (amount_minor >= 0),
  status TEXT NOT NULL CHECK (status IN ('pending','requires_action','paid','cancelled','expired','refunded','partially_refunded','failed')),
  idempotency_key TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  UNIQUE (owner_id, idempotency_key),
  UNIQUE (provider, provider_order_id)
);
CREATE INDEX IF NOT EXISTS billing_orders_owner_created_idx ON billing_orders(owner_id, created_at DESC);

CREATE TABLE IF NOT EXISTS billing_subscriptions (
  id TEXT PRIMARY KEY,
  owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  product_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_subscription_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('incomplete','active','past_due','paused','cancelled','expired')),
  current_period_start BIGINT,
  current_period_end BIGINT,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  UNIQUE (provider, provider_subscription_id)
);
CREATE INDEX IF NOT EXISTS billing_subscriptions_owner_status_idx ON billing_subscriptions(owner_id, status, updated_at DESC);

CREATE TABLE IF NOT EXISTS entitlement_grants (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  feature TEXT NOT NULL CHECK (feature IN ('deep_report','advisor_workspace','time_cards')),
  source_type TEXT NOT NULL CHECK (source_type IN ('order','subscription','manual','migration')),
  source_id TEXT NOT NULL,
  quantity INTEGER CHECK (quantity IS NULL OR quantity >= 0),
  starts_at BIGINT NOT NULL,
  ends_at BIGINT,
  revoked_at BIGINT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at BIGINT NOT NULL,
  UNIQUE (owner_id, feature, source_type, source_id)
);
CREATE INDEX IF NOT EXISTS entitlement_grants_owner_feature_idx ON entitlement_grants(owner_id, feature, starts_at, ends_at);

CREATE TABLE IF NOT EXISTS entitlement_usage (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  feature TEXT NOT NULL,
  grant_id TEXT NOT NULL REFERENCES entitlement_grants(id) ON DELETE RESTRICT,
  usage_key TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  reference_id TEXT,
  created_at BIGINT NOT NULL,
  UNIQUE (owner_id, feature, usage_key)
);
CREATE INDEX IF NOT EXISTS entitlement_usage_grant_idx ON entitlement_usage(grant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS billing_refunds (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES billing_orders(id) ON DELETE RESTRICT,
  owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  provider_refund_id TEXT,
  amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
  status TEXT NOT NULL CHECK (status IN ('pending','succeeded','failed','cancelled')),
  reason TEXT,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  UNIQUE (provider_refund_id)
);

CREATE TABLE IF NOT EXISTS billing_webhook_events (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  provider_event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('processing','processed','ignored','failed')),
  error_code TEXT,
  received_at BIGINT NOT NULL,
  processed_at BIGINT,
  UNIQUE (provider, provider_event_id)
);
CREATE INDEX IF NOT EXISTS billing_webhook_events_status_idx ON billing_webhook_events(status, received_at);

-- Rollback requires resolving active paid access and financial retention first.
-- DROP TABLE IF EXISTS billing_webhook_events;
-- DROP TABLE IF EXISTS billing_refunds;
-- DROP TABLE IF EXISTS entitlement_usage;
-- DROP TABLE IF EXISTS entitlement_grants;
-- DROP TABLE IF EXISTS billing_subscriptions;
-- DROP TABLE IF EXISTS billing_orders;
