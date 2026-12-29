ALTER TABLE mods
    ADD COLUMN IF NOT EXISTS primary_locale VARCHAR(16) NOT NULL DEFAULT 'en-US';

CREATE TABLE IF NOT EXISTS project_translations (
    project_id BIGINT NOT NULL REFERENCES mods(id) ON DELETE CASCADE,
    locale VARCHAR(16) NOT NULL,
    description TEXT,
    body TEXT,
    gallery JSONB NOT NULL DEFAULT '{}'::jsonb,
    based_on_source_hash VARCHAR(64),
    source_snapshot_description TEXT,
    source_snapshot_body TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    PRIMARY KEY (project_id, locale)
);

CREATE INDEX IF NOT EXISTS idx_project_translations_locale ON project_translations (locale);
