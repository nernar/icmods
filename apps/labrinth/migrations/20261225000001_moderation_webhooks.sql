CREATE TABLE IF NOT EXISTS moderation_webhooks (
    id BIGINT PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(128) NOT NULL,
    url TEXT NOT NULL,
    secret VARCHAR(128) NOT NULL,
    events TEXT[] NOT NULL DEFAULT ARRAY['project_review', 'report_created']::TEXT[],
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_delivery_at TIMESTAMPTZ,
    last_status_code INT
);

CREATE INDEX IF NOT EXISTS idx_moderation_webhooks_owner ON moderation_webhooks (owner_id);
CREATE INDEX IF NOT EXISTS idx_moderation_webhooks_enabled ON moderation_webhooks (enabled) WHERE enabled = TRUE;
