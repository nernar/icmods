CREATE TABLE IF NOT EXISTS legacy_project_ids (
    legacy_id BIGINT PRIMARY KEY,
    project_id BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_legacy_project_ids_project_id ON legacy_project_ids (project_id);

-- Empty table migration; legacy ID mappings are inserted separately into public.legacy_project_ids.
