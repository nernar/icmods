use super::ids::{ProjectId, UserId};
use super::DatabaseError;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use sqlx::{postgres::PgRow, PgPool, Row};
use std::collections::HashMap;

pub fn default_primary_locale() -> String {
    "en-US".to_string()
}

pub fn is_valid_bcp47_locale(locale: &str) -> bool {
    if locale.is_empty() || locale.len() > 16 {
        return false;
    }
    let parts: Vec<&str> = locale.split('-').collect();
    if parts.is_empty() || parts.len() > 3 {
        return false;
    }
    let lang = parts[0];
    if lang.len() < 2 || lang.len() > 3 || !lang.chars().all(|c| c.is_ascii_alphabetic()) {
        return false;
    }
    for sub in &parts[1..] {
        if sub.len() < 2 || sub.len() > 8 || !sub.chars().all(|c| c.is_ascii_alphanumeric()) {
            return false;
        }
    }
    true
}

pub fn compute_source_hash(description: &str, body: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(description.as_bytes());
    hasher.update(b"\0");
    hasher.update(body.as_bytes());
    hex::encode(hasher.finalize())
}

pub fn parse_preferred_locale(query_locale: Option<&str>, accept_language: Option<&str>) -> Option<String> {
    if let Some(loc) = query_locale {
        let trimmed = loc.trim();
        if is_valid_bcp47_locale(trimmed) {
            return Some(trimmed.to_string());
        }
    }
    if let Some(header) = accept_language {
        for part in header.split(',') {
            let candidate = part.split(';').next().unwrap_or("").trim();
            if is_valid_bcp47_locale(candidate) {
                return Some(candidate.to_string());
            }
        }
    }
    None
}

pub fn pick_best_translation<'a>(
    translations: &'a [ProjectTranslation],
    requested: &str,
) -> Option<&'a ProjectTranslation> {
    let req_lower = requested.to_ascii_lowercase();
    if let Some(exact) = translations
        .iter()
        .find(|t| t.locale.to_ascii_lowercase() == req_lower)
    {
        return Some(exact);
    }
    let base = req_lower.split('-').next().unwrap_or("");
    if !base.is_empty() {
        return translations.iter().find(|t| {
            let t_lower = t.locale.to_ascii_lowercase();
            t_lower == base || t_lower.starts_with(&format!("{}-", base))
        });
    }
    None
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct GalleryTranslation {
    pub title: Option<String>,
    pub description: Option<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ProjectTranslation {
    pub locale: String,
    pub description: Option<String>,
    pub body: Option<String>,
    pub gallery: HashMap<String, GalleryTranslation>,
    pub based_on_source_hash: Option<String>,
    pub source_snapshot_description: Option<String>,
    pub source_snapshot_body: Option<String>,
    pub updated_at: DateTime<Utc>,
    pub updated_by: Option<UserId>,
}

impl ProjectTranslation {
    fn from_row(row: PgRow) -> Self {
        let updated_by: Option<i64> = row.get("updated_by");
        let gallery = row
            .try_get::<serde_json::Value, _>("gallery")
            .ok()
            .and_then(|v| serde_json::from_value(v).ok())
            .unwrap_or_default();
        Self {
            locale: row.get("locale"),
            description: row.get("description"),
            body: row.get("body"),
            gallery,
            based_on_source_hash: row.get("based_on_source_hash"),
            source_snapshot_description: row.get("source_snapshot_description"),
            source_snapshot_body: row.get("source_snapshot_body"),
            updated_at: row.get("updated_at"),
            updated_by: updated_by.map(UserId),
        }
    }

    pub async fn get_for_project(
        project_id: ProjectId,
        pool: &PgPool,
    ) -> Result<Vec<Self>, DatabaseError> {
        let rows = sqlx::query(
            "
            SELECT locale, description, body, gallery,
                   based_on_source_hash, source_snapshot_description, source_snapshot_body,
                   updated_at, updated_by
            FROM project_translations
            WHERE project_id = $1
            ORDER BY locale ASC
            ",
        )
        .bind(project_id.0)
        .fetch_all(pool)
        .await?;

        Ok(rows.into_iter().map(Self::from_row).collect())
    }

    #[allow(clippy::too_many_arguments)]
    pub async fn upsert(
        project_id: ProjectId,
        locale: &str,
        description: Option<&str>,
        body: Option<&str>,
        gallery: &HashMap<String, GalleryTranslation>,
        based_on_source_hash: &str,
        source_snapshot_description: &str,
        source_snapshot_body: &str,
        updated_by: UserId,
        pool: &PgPool,
    ) -> Result<Self, DatabaseError> {
        let gallery_json = serde_json::to_value(gallery).unwrap_or_else(|_| serde_json::json!({}));
        let row = sqlx::query(
            "
            INSERT INTO project_translations (
                project_id, locale, description, body, gallery,
                based_on_source_hash, source_snapshot_description, source_snapshot_body,
                updated_at, updated_by
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), $9)
            ON CONFLICT (project_id, locale) DO UPDATE SET
                description = EXCLUDED.description,
                body = EXCLUDED.body,
                gallery = EXCLUDED.gallery,
                based_on_source_hash = EXCLUDED.based_on_source_hash,
                source_snapshot_description = EXCLUDED.source_snapshot_description,
                source_snapshot_body = EXCLUDED.source_snapshot_body,
                updated_at = NOW(),
                updated_by = EXCLUDED.updated_by
            RETURNING locale, description, body, gallery,
                      based_on_source_hash, source_snapshot_description, source_snapshot_body,
                      updated_at, updated_by
            ",
        )
        .bind(project_id.0)
        .bind(locale)
        .bind(description)
        .bind(body)
        .bind(gallery_json)
        .bind(based_on_source_hash)
        .bind(source_snapshot_description)
        .bind(source_snapshot_body)
        .bind(updated_by.0)
        .fetch_one(pool)
        .await?;

        Ok(Self::from_row(row))
    }

    pub async fn get_descriptions_for_projects(
        project_ids: &[i64],
        requested: &str,
        pool: &PgPool,
    ) -> Result<HashMap<i64, String>, DatabaseError> {
        if project_ids.is_empty() {
            return Ok(HashMap::new());
        }
        let rows = sqlx::query(
            "
            SELECT pt.project_id, pt.locale, pt.description, m.primary_locale
            FROM project_translations pt
            JOIN mods m ON m.id = pt.project_id
            WHERE pt.project_id = ANY($1)
              AND pt.description IS NOT NULL
              AND BTRIM(pt.description) <> ''
            ",
        )
        .bind(project_ids)
        .fetch_all(pool)
        .await?;

        let req_lower = requested.to_ascii_lowercase();
        let req_base = req_lower.split('-').next().unwrap_or("");
        let mut exact: HashMap<i64, String> = HashMap::new();
        let mut fallback: HashMap<i64, String> = HashMap::new();
        for row in rows {
            let pid: i64 = row.get("project_id");
            let primary: String = row.get("primary_locale");
            let primary_lower = primary.to_ascii_lowercase();
            if primary_lower == req_lower {
                continue;
            }
            let loc: String = row.get("locale");
            let desc: String = row.get("description");
            let loc_lower = loc.to_ascii_lowercase();
            if loc_lower == req_lower {
                exact.insert(pid, desc);
            } else if !req_base.is_empty()
                && (loc_lower == req_base || loc_lower.starts_with(&format!("{}-", req_base)))
            {
                fallback.entry(pid).or_insert(desc);
            }
        }
        for (pid, desc) in fallback {
            exact.entry(pid).or_insert(desc);
        }
        Ok(exact)
    }

    pub async fn delete(
        project_id: ProjectId,
        locale: &str,
        pool: &PgPool,
    ) -> Result<bool, DatabaseError> {
        let result = sqlx::query(
            "DELETE FROM project_translations WHERE project_id = $1 AND locale = $2",
        )
        .bind(project_id.0)
        .bind(locale)
        .execute(pool)
        .await?;

        Ok(result.rows_affected() > 0)
    }
}
