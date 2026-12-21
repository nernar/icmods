ALTER TABLE mods
    ADD COLUMN IF NOT EXISTS is_exclusive BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS has_native_libs BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS ai_usage VARCHAR(32) NOT NULL DEFAULT 'none',
    ADD COLUMN IF NOT EXISTS ai_usage_locked BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_mods_is_exclusive ON mods (is_exclusive) WHERE is_exclusive = TRUE;
CREATE INDEX IF NOT EXISTS idx_mods_ai_usage ON mods (ai_usage);
CREATE INDEX IF NOT EXISTS idx_analytics_downloads_project_recorded ON analytics_downloads (project_id, recorded DESC);
