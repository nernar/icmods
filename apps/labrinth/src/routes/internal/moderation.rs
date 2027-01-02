use super::ApiError;
use crate::database;
use crate::database::redis::RedisPool;
use crate::models::ids::random_base62;
use crate::models::projects::ProjectStatus;
use crate::queue::moderation::{ApprovalType, IdentifiedFile, MissingMetadata};
use crate::queue::session::AuthQueue;
use crate::{auth::check_is_moderator_from_headers, models::pats::Scopes};
use actix_web::{web, HttpRequest, HttpResponse};
use serde::Deserialize;
use sqlx::PgPool;
use std::collections::HashMap;

pub fn config(cfg: &mut web::ServiceConfig) {
    cfg.route("moderation/projects", web::get().to(get_projects));
    cfg.route("moderation/recent_projects", web::get().to(get_recent_projects));
    cfg.route("moderation/recent_users", web::get().to(get_recent_users));
    cfg.route("moderation/recent_messages", web::get().to(get_recent_messages));
    cfg.route("moderation/review_history", web::get().to(get_review_history));
    cfg.route("moderation/reports_history", web::get().to(get_reports_history));
    cfg.route("moderation/project/{id}", web::get().to(get_project_meta));
    cfg.route("moderation/project", web::post().to(set_project_meta));
    cfg.route("moderation/webhooks", web::get().to(list_webhooks));
    cfg.route("moderation/webhooks", web::post().to(create_webhook));
    cfg.route("moderation/webhooks/{id}", web::patch().to(update_webhook));
    cfg.route("moderation/webhooks/{id}", web::delete().to(delete_webhook));
    cfg.route("moderation/webhooks/{id}/test", web::post().to(test_webhook));
    cfg.route("moderation/webhooks/{id}/rotate", web::post().to(rotate_webhook_secret));
}

#[derive(Deserialize)]
pub struct ResultCount {
    #[serde(default = "default_count")]
    pub count: i16,
}

fn default_count() -> i16 {
    100
}

pub async fn get_projects(
    req: HttpRequest,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    count: web::Query<ResultCount>,
    session_queue: web::Data<AuthQueue>,
) -> Result<HttpResponse, ApiError> {
    check_is_moderator_from_headers(
        &req,
        &**pool,
        &redis,
        &session_queue,
        Some(&[Scopes::PROJECT_READ]),
    )
    .await?;

    use futures::stream::TryStreamExt;

    let project_ids = sqlx::query!(
        "
        SELECT id FROM mods
        WHERE status = $1
        ORDER BY queued ASC
        LIMIT $2;
        ",
        ProjectStatus::Processing.as_str(),
        count.count as i64
    )
    .fetch(&**pool)
    .map_ok(|m| database::models::ProjectId(m.id))
    .try_collect::<Vec<database::models::ProjectId>>()
    .await?;

    let mut projects: Vec<_> =
        database::Project::get_many_ids(&project_ids, &**pool, &redis)
            .await?
            .into_iter()
            .map(crate::models::projects::Project::from)
            .collect();

    crate::routes::v2::projects::apply_v3_list_translations(
        &req,
        &mut projects,
        &pool,
    )
    .await;

    Ok(HttpResponse::Ok().json(projects))
}

pub async fn get_project_meta(
    req: HttpRequest,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    session_queue: web::Data<AuthQueue>,
    info: web::Path<(String,)>,
) -> Result<HttpResponse, ApiError> {
    check_is_moderator_from_headers(
        &req,
        &**pool,
        &redis,
        &session_queue,
        Some(&[Scopes::PROJECT_READ]),
    )
    .await?;

    let project_id = info.into_inner().0;
    let project =
        database::models::Project::get(&project_id, &**pool, &redis).await?;

    if let Some(project) = project {
        let rows = sqlx::query!(
            "
            SELECT
            f.metadata, v.id version_id
            FROM versions v
            INNER JOIN files f ON f.version_id = v.id
            WHERE v.mod_id = $1
            ",
            project.inner.id.0
        )
        .fetch_all(&**pool)
        .await?;

        let mut merged = MissingMetadata {
            identified: HashMap::new(),
            flame_files: HashMap::new(),
            unknown_files: HashMap::new(),
        };

        let mut check_hashes = Vec::new();
        let mut check_flames = Vec::new();

        for row in rows {
            if let Some(metadata) = row
                .metadata
                .and_then(|x| serde_json::from_value::<MissingMetadata>(x).ok())
            {
                merged.identified.extend(metadata.identified);
                merged.flame_files.extend(metadata.flame_files);
                merged.unknown_files.extend(metadata.unknown_files);

                check_hashes.extend(merged.flame_files.keys().cloned());
                check_hashes.extend(merged.unknown_files.keys().cloned());
                check_flames
                    .extend(merged.flame_files.values().map(|x| x.id as i32));
            }
        }

        let rows = sqlx::query!(
            "
            SELECT encode(mef.sha1, 'escape') sha1, mel.status status
            FROM moderation_external_files mef
            INNER JOIN moderation_external_licenses mel ON mef.external_license_id = mel.id
            WHERE mef.sha1 = ANY($1)
            ",
            &check_hashes
                .iter()
                .map(|x| x.as_bytes().to_vec())
                .collect::<Vec<_>>()
        )
        .fetch_all(&**pool)
        .await?;

        for row in rows {
            if let Some(sha1) = row.sha1 {
                if let Some(val) = merged.flame_files.remove(&sha1) {
                    merged.identified.insert(
                        sha1,
                        IdentifiedFile {
                            file_name: val.file_name,
                            status: ApprovalType::from_string(&row.status)
                                .unwrap_or(ApprovalType::Unidentified),
                        },
                    );
                } else if let Some(val) = merged.unknown_files.remove(&sha1) {
                    merged.identified.insert(
                        sha1,
                        IdentifiedFile {
                            file_name: val,
                            status: ApprovalType::from_string(&row.status)
                                .unwrap_or(ApprovalType::Unidentified),
                        },
                    );
                }
            }
        }

        let rows = sqlx::query!(
            "
            SELECT mel.id, mel.flame_project_id, mel.status status
            FROM moderation_external_licenses mel
            WHERE mel.flame_project_id = ANY($1)
            ",
            &check_flames,
        )
        .fetch_all(&**pool)
        .await?;

        for row in rows {
            if let Some(sha1) = merged
                .flame_files
                .iter()
                .find(|x| Some(x.1.id as i32) == row.flame_project_id)
                .map(|x| x.0.clone())
            {
                if let Some(val) = merged.flame_files.remove(&sha1) {
                    merged.identified.insert(
                        sha1,
                        IdentifiedFile {
                            file_name: val.file_name.clone(),
                            status: ApprovalType::from_string(&row.status)
                                .unwrap_or(ApprovalType::Unidentified),
                        },
                    );
                }
            }
        }

        Ok(HttpResponse::Ok().json(merged))
    } else {
        Err(ApiError::NotFound)
    }
}

#[derive(Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum Judgement {
    Flame {
        id: i32,
        status: ApprovalType,
        link: String,
        title: String,
    },
    Unknown {
        status: ApprovalType,
        proof: Option<String>,
        link: Option<String>,
        title: Option<String>,
    },
}

pub async fn set_project_meta(
    req: HttpRequest,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    session_queue: web::Data<AuthQueue>,
    judgements: web::Json<HashMap<String, Judgement>>,
) -> Result<HttpResponse, ApiError> {
    check_is_moderator_from_headers(
        &req,
        &**pool,
        &redis,
        &session_queue,
        Some(&[Scopes::PROJECT_READ]),
    )
    .await?;

    let mut transaction = pool.begin().await?;

    let mut ids = Vec::new();
    let mut titles = Vec::new();
    let mut statuses = Vec::new();
    let mut links = Vec::new();
    let mut proofs = Vec::new();
    let mut flame_ids = Vec::new();

    let mut file_hashes = Vec::new();

    for (hash, judgement) in judgements.0 {
        let id = random_base62(8);

        let (title, status, link, proof, flame_id) = match judgement {
            Judgement::Flame {
                id,
                status,
                link,
                title,
            } => (
                Some(title),
                status,
                Some(link),
                Some("See Flame page/license for permission".to_string()),
                Some(id),
            ),
            Judgement::Unknown {
                status,
                proof,
                link,
                title,
            } => (title, status, link, proof, None),
        };

        ids.push(id as i64);
        titles.push(title);
        statuses.push(status.as_str());
        links.push(link);
        proofs.push(proof);
        flame_ids.push(flame_id);
        file_hashes.push(hash);
    }

    sqlx::query(
    "
        INSERT INTO moderation_external_licenses (id, title, status, link, proof, flame_project_id)
        SELECT * FROM UNNEST ($1::bigint[], $2::varchar[], $3::varchar[], $4::varchar[], $5::varchar[], $6::integer[])
        "
    )
        .bind(&ids[..])
        .bind(&titles[..])
        .bind(&statuses[..])
        .bind(&links[..])
        .bind(&proofs[..])
        .bind(&flame_ids[..])
        .execute(&mut *transaction)
        .await?;

    sqlx::query(
        "
            INSERT INTO moderation_external_files (sha1, external_license_id)
            SELECT * FROM UNNEST ($1::bytea[], $2::bigint[])
            ON CONFLICT (sha1)
            DO NOTHING
            ",
    )
    .bind(&file_hashes[..])
    .bind(&ids[..])
    .execute(&mut *transaction)
    .await?;

    transaction.commit().await?;

    Ok(HttpResponse::NoContent().finish())
}


#[derive(serde::Serialize)]
pub struct ModerationWebhookResponse {
    pub id: String,
    pub name: String,
    pub url: String,
    pub events: Vec<String>,
    pub enabled: bool,
    pub created: chrono::DateTime<chrono::Utc>,
    pub last_delivery_at: Option<chrono::DateTime<chrono::Utc>>,
    pub last_status_code: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub secret: Option<String>,
}

#[derive(Deserialize)]
pub struct CreateModerationWebhook {
    pub name: String,
    pub url: String,
    pub events: Vec<String>,
}

#[derive(Deserialize)]
pub struct UpdateModerationWebhook {
    pub name: Option<String>,
    pub url: Option<String>,
    pub events: Option<Vec<String>>,
    pub enabled: Option<bool>,
}

fn row_to_webhook(row: &sqlx::postgres::PgRow, include_secret: bool) -> ModerationWebhookResponse {
    use sqlx::Row;
    let id: i64 = row.get("id");
    ModerationWebhookResponse {
        id: crate::models::ids::base62_impl::to_base62(id as u64),
        name: row.get("name"),
        url: row.get("url"),
        events: row.get("events"),
        enabled: row.get("enabled"),
        created: row.get("created"),
        last_delivery_at: row.get("last_delivery_at"),
        last_status_code: row.get("last_status_code"),
        secret: if include_secret {
            Some(row.get("secret"))
        } else {
            None
        },
    }
}

pub async fn list_webhooks(
    req: HttpRequest,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    session_queue: web::Data<AuthQueue>,
) -> Result<HttpResponse, ApiError> {
    let user = check_is_moderator_from_headers(&req, &**pool, &redis, &session_queue, None).await?;
    let rows = if user.role.is_admin() {
        sqlx::query(
            "SELECT id, name, url, secret, events, enabled, created, last_delivery_at, last_status_code FROM moderation_webhooks ORDER BY created DESC",
        )
        .fetch_all(&**pool)
        .await?
    } else {
        sqlx::query(
            "SELECT id, name, url, secret, events, enabled, created, last_delivery_at, last_status_code FROM moderation_webhooks WHERE owner_id = $1 ORDER BY created DESC",
        )
        .bind(user.id.0 as i64)
        .fetch_all(&**pool)
        .await?
    };

    let list: Vec<ModerationWebhookResponse> =
        rows.iter().map(|r| row_to_webhook(r, false)).collect();
    Ok(HttpResponse::Ok().json(list))
}

pub async fn create_webhook(
    req: HttpRequest,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    session_queue: web::Data<AuthQueue>,
    body: web::Json<CreateModerationWebhook>,
) -> Result<HttpResponse, ApiError> {
    let user = check_is_moderator_from_headers(&req, &**pool, &redis, &session_queue, None).await?;
    let name = body.name.trim();
    if name.is_empty() || name.len() > 128 {
        return Err(ApiError::InvalidInput(
            "Webhook name must be between 1 and 128 characters".to_string(),
        ));
    }
    let url = crate::util::webhook::validate_webhook_url(&body.url)?;
    let events = crate::util::webhook::normalize_webhook_events(&body.events)?;
    let secret = crate::util::webhook::generate_webhook_secret();
    let id = random_base62(8) as i64;

    let row = sqlx::query(
        "
        INSERT INTO moderation_webhooks (id, owner_id, name, url, secret, events, enabled)
        VALUES ($1, $2, $3, $4, $5, $6, TRUE)
        RETURNING id, name, url, secret, events, enabled, created, last_delivery_at, last_status_code
        ",
    )
    .bind(id)
    .bind(user.id.0 as i64)
    .bind(name)
    .bind(&url)
    .bind(&secret)
    .bind(&events)
    .fetch_one(&**pool)
    .await?;

    Ok(HttpResponse::Ok().json(row_to_webhook(&row, true)))
}

pub async fn update_webhook(
    req: HttpRequest,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    session_queue: web::Data<AuthQueue>,
    info: web::Path<(String,)>,
    body: web::Json<UpdateModerationWebhook>,
) -> Result<HttpResponse, ApiError> {
    use sqlx::Row;
    let user = check_is_moderator_from_headers(&req, &**pool, &redis, &session_queue, None).await?;
    let webhook_id =
        crate::models::ids::base62_impl::parse_base62(&info.into_inner().0).map_err(|_| {
            ApiError::InvalidInput("Invalid webhook ID".to_string())
        })? as i64;

    let existing = sqlx::query(
        "SELECT id, owner_id, name, url, secret, events, enabled FROM moderation_webhooks WHERE id = $1",
    )
    .bind(webhook_id)
    .fetch_optional(&**pool)
    .await?
    .ok_or(ApiError::NotFound)?;

    let owner_id: i64 = existing.get("owner_id");
    if !user.role.is_admin() && owner_id != user.id.0 as i64 {
        return Err(ApiError::NotFound);
    }

    let name = match &body.name {
        Some(n) => {
            let trimmed = n.trim();
            if trimmed.is_empty() || trimmed.len() > 128 {
                return Err(ApiError::InvalidInput(
                    "Webhook name must be between 1 and 128 characters".to_string(),
                ));
            }
            trimmed.to_string()
        }
        None => existing.get("name"),
    };
    let url = match &body.url {
        Some(u) => crate::util::webhook::validate_webhook_url(u)?,
        None => existing.get("url"),
    };
    let events: Vec<String> = match &body.events {
        Some(ev) => crate::util::webhook::normalize_webhook_events(ev)?,
        None => existing.get("events"),
    };
    let enabled: bool = body.enabled.unwrap_or_else(|| existing.get("enabled"));

    let row = sqlx::query(
        "
        UPDATE moderation_webhooks
        SET name = $1, url = $2, events = $3, enabled = $4
        WHERE id = $5
        RETURNING id, name, url, secret, events, enabled, created, last_delivery_at, last_status_code
        ",
    )
    .bind(&name)
    .bind(&url)
    .bind(&events)
    .bind(enabled)
    .bind(webhook_id)
    .fetch_one(&**pool)
    .await?;

    Ok(HttpResponse::Ok().json(row_to_webhook(&row, false)))
}

pub async fn delete_webhook(
    req: HttpRequest,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    session_queue: web::Data<AuthQueue>,
    info: web::Path<(String,)>,
) -> Result<HttpResponse, ApiError> {
    let user = check_is_moderator_from_headers(&req, &**pool, &redis, &session_queue, None).await?;
    let webhook_id =
        crate::models::ids::base62_impl::parse_base62(&info.into_inner().0).map_err(|_| {
            ApiError::InvalidInput("Invalid webhook ID".to_string())
        })? as i64;

    let result = if user.role.is_admin() {
        sqlx::query("DELETE FROM moderation_webhooks WHERE id = $1")
            .bind(webhook_id)
            .execute(&**pool)
            .await?
    } else {
        sqlx::query("DELETE FROM moderation_webhooks WHERE id = $1 AND owner_id = $2")
            .bind(webhook_id)
            .bind(user.id.0 as i64)
            .execute(&**pool)
            .await?
    };

    if result.rows_affected() == 0 {
        return Err(ApiError::NotFound);
    }
    Ok(HttpResponse::NoContent().finish())
}

pub async fn rotate_webhook_secret(
    req: HttpRequest,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    session_queue: web::Data<AuthQueue>,
    info: web::Path<(String,)>,
) -> Result<HttpResponse, ApiError> {
    let user = check_is_moderator_from_headers(&req, &**pool, &redis, &session_queue, None).await?;
    let webhook_id =
        crate::models::ids::base62_impl::parse_base62(&info.into_inner().0).map_err(|_| {
            ApiError::InvalidInput("Invalid webhook ID".to_string())
        })? as i64;
    let new_secret = crate::util::webhook::generate_webhook_secret();

    let row = if user.role.is_admin() {
        sqlx::query(
            "UPDATE moderation_webhooks SET secret = $1 WHERE id = $2 RETURNING id, name, url, secret, events, enabled, created, last_delivery_at, last_status_code",
        )
        .bind(&new_secret)
        .bind(webhook_id)
        .fetch_optional(&**pool)
        .await?
    } else {
        sqlx::query(
            "UPDATE moderation_webhooks SET secret = $1 WHERE id = $2 AND owner_id = $3 RETURNING id, name, url, secret, events, enabled, created, last_delivery_at, last_status_code",
        )
        .bind(&new_secret)
        .bind(webhook_id)
        .bind(user.id.0 as i64)
        .fetch_optional(&**pool)
        .await?
    }
    .ok_or(ApiError::NotFound)?;

    Ok(HttpResponse::Ok().json(row_to_webhook(&row, true)))
}

pub async fn test_webhook(
    req: HttpRequest,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    session_queue: web::Data<AuthQueue>,
    info: web::Path<(String,)>,
) -> Result<HttpResponse, ApiError> {
    use sqlx::Row;
    let user = check_is_moderator_from_headers(&req, &**pool, &redis, &session_queue, None).await?;
    let webhook_id =
        crate::models::ids::base62_impl::parse_base62(&info.into_inner().0).map_err(|_| {
            ApiError::InvalidInput("Invalid webhook ID".to_string())
        })? as i64;

    let row = if user.role.is_admin() {
        sqlx::query("SELECT id, name, url, secret FROM moderation_webhooks WHERE id = $1")
            .bind(webhook_id)
            .fetch_optional(&**pool)
            .await?
    } else {
        sqlx::query("SELECT id, name, url, secret FROM moderation_webhooks WHERE id = $1 AND owner_id = $2")
            .bind(webhook_id)
            .bind(user.id.0 as i64)
            .fetch_optional(&**pool)
            .await?
    }
    .ok_or(ApiError::NotFound)?;

    let id: i64 = row.get("id");
    let name: String = row.get("name");
    let url: String = row.get("url");
    let secret: String = row.get("secret");

    let payload = serde_json::json!({
        "event": "ping",
        "timestamp": chrono::Utc::now().to_rfc3339(),
        "webhook_name": name,
        "triggered_by": user.username,
    });

    let (ok, status_code, error) =
        crate::util::webhook::send_signed_webhook(id, &url, &secret, "ping", &payload, &**pool)
            .await;

    Ok(HttpResponse::Ok().json(serde_json::json!({
        "ok": ok,
        "status_code": status_code,
        "error": error,
    })))
}

#[derive(Deserialize)]
pub struct PaginationQuery {
    #[serde(default)]
    pub offset: i64,
    #[serde(default = "default_page_limit")]
    pub limit: i64,
}

fn default_page_limit() -> i64 {
    10
}

#[derive(Deserialize)]
pub struct RecentProjectsQuery {
    #[serde(default = "default_project_sort")]
    pub sort: String,
    #[serde(default = "default_project_type")]
    pub project_type: String,
    #[serde(default)]
    pub offset: i64,
    #[serde(default = "default_page_limit")]
    pub limit: i64,
}

fn default_project_sort() -> String {
    "created".to_string()
}

fn default_project_type() -> String {
    "all".to_string()
}

#[derive(Deserialize)]
pub struct RecentUsersQuery {
    #[serde(default)]
    pub offset: i64,
    #[serde(default = "default_page_limit")]
    pub limit: i64,
    pub has_projects: Option<bool>,
    pub has_comments: Option<bool>,
}

#[derive(Deserialize)]
pub struct RecentMessagesQuery {
    #[serde(default)]
    pub offset: i64,
    #[serde(default = "default_page_limit")]
    pub limit: i64,
    pub user_id: Option<String>,
    pub message_type: Option<String>,
}

const PROJECT_TYPE_EXISTS_SQL: &str = "
    EXISTS (
        SELECT 1
        FROM versions v_pt
        INNER JOIN loaders_versions lv_pt ON v_pt.id = lv_pt.version_id
        INNER JOIN loaders l_pt ON lv_pt.loader_id = l_pt.id
        INNER JOIN loaders_project_types lpt_pt ON lpt_pt.joining_loader_id = l_pt.id
        INNER JOIN project_types pt_pt ON pt_pt.id = lpt_pt.joining_project_type_id
        WHERE v_pt.mod_id = m.id AND pt_pt.name = $1
    )
";

pub async fn get_recent_projects(
    req: HttpRequest,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    query: web::Query<RecentProjectsQuery>,
    session_queue: web::Data<AuthQueue>,
) -> Result<HttpResponse, ApiError> {
    use sqlx::Row;
    check_is_moderator_from_headers(
        &req,
        &**pool,
        &redis,
        &session_queue,
        Some(&[Scopes::PROJECT_READ]),
    )
    .await?;

    let offset = query.offset.max(0);
    let limit = query.limit.clamp(1, 50);
    let sort = match query.sort.as_str() {
        "updated" => "updated",
        "latest_version" => "latest_version",
        _ => "created",
    };
    let project_type = query.project_type.trim().to_lowercase();
    let filter_type = matches!(project_type.as_str(), "mod" | "modpack" | "server");

    let mut conditions: Vec<String> = Vec::new();
    if sort == "latest_version" {
        conditions.push("EXISTS (SELECT 1 FROM versions v_any WHERE v_any.mod_id = m.id)".to_string());
    }
    if filter_type {
        conditions.push(PROJECT_TYPE_EXISTS_SQL.to_string());
    }
    let where_clause = if conditions.is_empty() {
        String::new()
    } else {
        format!("WHERE {}", conditions.join(" AND "))
    };
    let order_clause = match sort {
        "updated" => "ORDER BY m.updated DESC, m.id DESC",
        "latest_version" => {
            "ORDER BY (SELECT MAX(v_max.date_published) FROM versions v_max WHERE v_max.mod_id = m.id) DESC, m.id DESC"
        }
        _ => "ORDER BY m.published DESC, m.id DESC",
    };

    let count_sql = format!("SELECT COUNT(*)::bigint AS total FROM mods m {}", where_clause);
    let mut count_q = sqlx::query(&count_sql);
    if filter_type {
        count_q = count_q.bind(&project_type);
    }
    let total: i64 = count_q.fetch_one(&**pool).await?.get("total");

    let limit_idx = if filter_type { 2 } else { 1 };
    let offset_idx = limit_idx + 1;
    let ids_sql = format!(
        "SELECT m.id FROM mods m {} {} LIMIT ${} OFFSET ${}",
        where_clause, order_clause, limit_idx, offset_idx
    );
    let mut ids_q = sqlx::query(&ids_sql);
    if filter_type {
        ids_q = ids_q.bind(&project_type);
    }
    let rows = ids_q.bind(limit).bind(offset).fetch_all(&**pool).await?;
    let project_ids: Vec<database::models::ids::ProjectId> = rows
        .into_iter()
        .map(|row| database::models::ids::ProjectId(row.get::<i64, _>("id")))
        .collect();

    let fetched = database::Project::get_many_ids(&project_ids, &**pool, &redis).await?;
    let mut by_id: HashMap<u64, crate::models::projects::Project> = fetched
        .into_iter()
        .map(|qp| {
            let proj = crate::models::projects::Project::from(qp);
            (proj.id.0, proj)
        })
        .collect();
    let mut hits: Vec<crate::models::projects::Project> = project_ids
        .into_iter()
        .filter_map(|pid| by_id.remove(&(pid.0 as u64)))
        .collect();
    crate::routes::v2::projects::apply_v3_list_translations(
        &req,
        &mut hits,
        &pool,
    )
    .await;

    Ok(HttpResponse::Ok().json(serde_json::json!({
        "hits": hits,
        "total": total,
        "offset": offset,
        "limit": limit,
    })))
}

pub async fn get_recent_users(
    req: HttpRequest,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    query: web::Query<RecentUsersQuery>,
    session_queue: web::Data<AuthQueue>,
) -> Result<HttpResponse, ApiError> {
    use sqlx::Row;
    check_is_moderator_from_headers(&req, &**pool, &redis, &session_queue, None).await?;

    let offset = query.offset.max(0);
    let limit = query.limit.clamp(1, 50);

    let total: i64 = sqlx::query(
        "
        WITH user_stats AS (
            SELECT
                u.id,
                (
                    SELECT COUNT(DISTINCT m.id)::bigint
                    FROM team_members tm
                    INNER JOIN mods m ON m.team_id = tm.team_id
                    WHERE tm.user_id = u.id AND tm.accepted = TRUE
                ) AS projects_count,
                (
                    SELECT COUNT(*)::bigint
                    FROM threads_messages msg
                    INNER JOIN threads t ON t.id = msg.thread_id
                    WHERE msg.author_id = u.id
                      AND t.thread_type IN ('comment', 'project')
                      AND msg.body->>'type' = 'text'
                ) AS comments_count
            FROM users u
        )
        SELECT COUNT(*)::bigint AS total
        FROM user_stats
        WHERE ($1::boolean IS NULL OR (projects_count > 0) = $1)
          AND ($2::boolean IS NULL OR (comments_count > 0) = $2)
        ",
    )
    .bind(query.has_projects)
    .bind(query.has_comments)
    .fetch_one(&**pool)
    .await?
    .get("total");

    let rows = sqlx::query(
        "
        WITH user_stats AS (
            SELECT
                u.id,
                u.username,
                u.avatar_url,
                u.role,
                u.created,
                (
                    SELECT COUNT(DISTINCT m.id)::bigint
                    FROM team_members tm
                    INNER JOIN mods m ON m.team_id = tm.team_id
                    WHERE tm.user_id = u.id AND tm.accepted = TRUE
                ) AS projects_count,
                (
                    SELECT COUNT(*)::bigint
                    FROM threads_messages msg
                    INNER JOIN threads t ON t.id = msg.thread_id
                    WHERE msg.author_id = u.id
                      AND t.thread_type IN ('comment', 'project')
                      AND msg.body->>'type' = 'text'
                ) AS comments_count
            FROM users u
        )
        SELECT id, username, avatar_url, role, created, projects_count, comments_count
        FROM user_stats
        WHERE ($1::boolean IS NULL OR (projects_count > 0) = $1)
          AND ($2::boolean IS NULL OR (comments_count > 0) = $2)
        ORDER BY created DESC, id DESC
        LIMIT $3 OFFSET $4
        ",
    )
    .bind(query.has_projects)
    .bind(query.has_comments)
    .bind(limit)
    .bind(offset)
    .fetch_all(&**pool)
    .await?;

    let hits: Vec<serde_json::Value> = rows
        .into_iter()
        .map(|row| {
            let id = crate::models::users::UserId(row.get::<i64, _>("id") as u64);
            let username: String = row.get("username");
            let avatar_url: Option<String> = row.get("avatar_url");
            let role: String = row.get("role");
            let created: chrono::DateTime<chrono::Utc> = row.get("created");
            let projects_count: i64 = row.get("projects_count");
            let comments_count: i64 = row.get("comments_count");
            serde_json::json!({
                "id": id,
                "username": username,
                "avatar_url": avatar_url,
                "role": role,
                "created": created,
                "projects_count": projects_count,
                "comments_count": comments_count,
            })
        })
        .collect();

    Ok(HttpResponse::Ok().json(serde_json::json!({
        "hits": hits,
        "total": total,
        "offset": offset,
        "limit": limit,
    })))
}

pub async fn get_recent_messages(
    req: HttpRequest,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    query: web::Query<RecentMessagesQuery>,
    session_queue: web::Data<AuthQueue>,
) -> Result<HttpResponse, ApiError> {
    use sqlx::Row;
    check_is_moderator_from_headers(&req, &**pool, &redis, &session_queue, None).await?;

    let offset = query.offset.max(0);
    let limit = query.limit.clamp(1, 50);

    let filter_user_id: Option<i64> = if let Some(raw_user) = query.user_id.as_deref() {
        let trimmed = raw_user.trim();
        if trimmed.is_empty() {
            None
        } else if let Ok(parsed) = crate::models::ids::base62_impl::parse_base62(trimmed) {
            Some(parsed as i64)
        } else {
            let found = sqlx::query("SELECT id FROM users WHERE LOWER(username) = LOWER($1)")
                .bind(trimmed)
                .fetch_optional(&**pool)
                .await?;
            match found {
                Some(row) => Some(row.get::<i64, _>("id")),
                None => {
                    return Ok(HttpResponse::Ok().json(serde_json::json!({
                        "hits": [],
                        "total": 0,
                        "offset": offset,
                        "limit": limit,
                    })));
                }
            }
        }
    } else {
        None
    };

    let filter_message_type: Option<&str> = match query.message_type.as_deref() {
        Some("comment") => Some("comment"),
        Some("moderation") => Some("moderation"),
        Some("private") => Some("private"),
        _ => None,
    };

    let total: i64 = sqlx::query(
        "
        SELECT COUNT(*)::bigint AS total
        FROM threads_messages msg
        INNER JOIN threads t ON t.id = msg.thread_id
        INNER JOIN mods m ON m.id = t.mod_id
        WHERE t.thread_type IN ('comment', 'project')
          AND msg.body->>'type' = 'text'
          AND ($1::bigint IS NULL OR msg.author_id = $1)
          AND (
              $2::text IS NULL
              OR ($2 = 'comment' AND t.thread_type = 'comment')
              OR ($2 = 'moderation' AND t.thread_type = 'project')
              OR ($2 = 'private' AND COALESCE((msg.body->>'private')::boolean, FALSE) = TRUE)
          )
        ",
    )
    .bind(filter_user_id)
    .bind(filter_message_type)
    .fetch_one(&**pool)
    .await?
    .get("total");

    let rows = sqlx::query(
        "
        SELECT
            msg.id,
            msg.thread_id,
            t.thread_type,
            m.id AS project_id,
            m.slug AS project_slug,
            m.name AS project_title,
            COALESCE((
                SELECT pt.name
                FROM versions v
                INNER JOIN loaders_versions lv ON v.id = lv.version_id
                INNER JOIN loaders l ON lv.loader_id = l.id
                INNER JOIN loaders_project_types lpt ON lpt.joining_loader_id = l.id
                INNER JOIN project_types pt ON pt.id = lpt.joining_project_type_id
                WHERE v.mod_id = m.id
                LIMIT 1
            ), 'mod') AS project_type,
            msg.author_id,
            u.username AS author_username,
            u.avatar_url AS author_avatar_url,
            COALESCE(msg.body->>'body', '') AS body_text,
            COALESCE((msg.body->>'private')::boolean, FALSE) AS is_private,
            msg.hide_identity,
            msg.created
        FROM threads_messages msg
        INNER JOIN threads t ON t.id = msg.thread_id
        INNER JOIN mods m ON m.id = t.mod_id
        LEFT JOIN users u ON u.id = msg.author_id
        WHERE t.thread_type IN ('comment', 'project')
          AND msg.body->>'type' = 'text'
          AND ($1::bigint IS NULL OR msg.author_id = $1)
          AND (
              $2::text IS NULL
              OR ($2 = 'comment' AND t.thread_type = 'comment')
              OR ($2 = 'moderation' AND t.thread_type = 'project')
              OR ($2 = 'private' AND COALESCE((msg.body->>'private')::boolean, FALSE) = TRUE)
          )
        ORDER BY msg.created DESC, msg.id DESC
        LIMIT $3 OFFSET $4
        ",
    )
    .bind(filter_user_id)
    .bind(filter_message_type)
    .bind(limit)
    .bind(offset)
    .fetch_all(&**pool)
    .await?;

    let hits: Vec<serde_json::Value> = rows
        .into_iter()
        .map(|row| {
            let thread_type: String = row.get("thread_type");
            let thread_kind = if thread_type == "comment" { "comment" } else { "moderation" };
            let author_id = row
                .get::<Option<i64>, _>("author_id")
                .map(|v| crate::models::users::UserId(v as u64));
            serde_json::json!({
                "id": crate::models::threads::ThreadMessageId(row.get::<i64, _>("id") as u64),
                "thread_id": crate::models::threads::ThreadId(row.get::<i64, _>("thread_id") as u64),
                "thread_kind": thread_kind,
                "project_id": crate::models::projects::ProjectId(row.get::<i64, _>("project_id") as u64),
                "project_slug": row.get::<Option<String>, _>("project_slug"),
                "project_title": row.get::<String, _>("project_title"),
                "project_type": row.get::<String, _>("project_type"),
                "author_id": author_id,
                "author_username": row.get::<Option<String>, _>("author_username"),
                "author_avatar_url": row.get::<Option<String>, _>("author_avatar_url"),
                "body": row.get::<String, _>("body_text"),
                "private": row.get::<bool, _>("is_private"),
                "hide_identity": row.get::<bool, _>("hide_identity"),
                "created": row.get::<chrono::DateTime<chrono::Utc>, _>("created"),
            })
        })
        .collect();

    Ok(HttpResponse::Ok().json(serde_json::json!({
        "hits": hits,
        "total": total,
        "offset": offset,
        "limit": limit,
    })))
}

pub async fn get_review_history(
    req: HttpRequest,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    query: web::Query<PaginationQuery>,
    session_queue: web::Data<AuthQueue>,
) -> Result<HttpResponse, ApiError> {
    use sqlx::Row;
    check_is_moderator_from_headers(&req, &**pool, &redis, &session_queue, None).await?;

    let offset = query.offset.max(0);
    let limit = query.limit.clamp(1, 50);

    let total: i64 = sqlx::query(
        "
        SELECT COUNT(*)::bigint AS total
        FROM threads_messages msg
        INNER JOIN threads t ON t.id = msg.thread_id
        INNER JOIN mods m ON m.id = t.mod_id
        WHERE t.thread_type = 'project'
          AND msg.body->>'type' = 'status_change'
        ",
    )
    .fetch_one(&**pool)
    .await?
    .get("total");

    let rows = sqlx::query(
        "
        SELECT
            msg.id,
            m.id AS project_id,
            m.slug AS project_slug,
            m.name AS project_title,
            COALESCE((
                SELECT pt.name
                FROM versions v
                INNER JOIN loaders_versions lv ON v.id = lv.version_id
                INNER JOIN loaders l ON lv.loader_id = l.id
                INNER JOIN loaders_project_types lpt ON lpt.joining_loader_id = l.id
                INNER JOIN project_types pt ON pt.id = lpt.joining_project_type_id
                WHERE v.mod_id = m.id
                LIMIT 1
            ), 'mod') AS project_type,
            msg.author_id,
            u.username AS author_username,
            u.avatar_url AS author_avatar_url,
            COALESCE(msg.body->>'old_status', 'draft') AS old_status,
            COALESCE(msg.body->>'new_status', 'draft') AS new_status,
            msg.hide_identity,
            msg.created
        FROM threads_messages msg
        INNER JOIN threads t ON t.id = msg.thread_id
        INNER JOIN mods m ON m.id = t.mod_id
        LEFT JOIN users u ON u.id = msg.author_id
        WHERE t.thread_type = 'project'
          AND msg.body->>'type' = 'status_change'
        ORDER BY msg.created DESC, msg.id DESC
        LIMIT $1 OFFSET $2
        ",
    )
    .bind(limit)
    .bind(offset)
    .fetch_all(&**pool)
    .await?;

    let hits: Vec<serde_json::Value> = rows
        .into_iter()
        .map(|row| {
            let author_id = row
                .get::<Option<i64>, _>("author_id")
                .map(|v| crate::models::users::UserId(v as u64));
            serde_json::json!({
                "id": crate::models::threads::ThreadMessageId(row.get::<i64, _>("id") as u64),
                "project_id": crate::models::projects::ProjectId(row.get::<i64, _>("project_id") as u64),
                "project_slug": row.get::<Option<String>, _>("project_slug"),
                "project_title": row.get::<String, _>("project_title"),
                "project_type": row.get::<String, _>("project_type"),
                "author_id": author_id,
                "author_username": row.get::<Option<String>, _>("author_username"),
                "author_avatar_url": row.get::<Option<String>, _>("author_avatar_url"),
                "old_status": row.get::<String, _>("old_status"),
                "new_status": row.get::<String, _>("new_status"),
                "hide_identity": row.get::<bool, _>("hide_identity"),
                "created": row.get::<chrono::DateTime<chrono::Utc>, _>("created"),
            })
        })
        .collect();

    Ok(HttpResponse::Ok().json(serde_json::json!({
        "hits": hits,
        "total": total,
        "offset": offset,
        "limit": limit,
    })))
}

pub async fn get_reports_history(
    req: HttpRequest,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    query: web::Query<PaginationQuery>,
    session_queue: web::Data<AuthQueue>,
) -> Result<HttpResponse, ApiError> {
    use sqlx::Row;
    check_is_moderator_from_headers(
        &req,
        &**pool,
        &redis,
        &session_queue,
        Some(&[Scopes::REPORT_READ]),
    )
    .await?;

    let offset = query.offset.max(0);
    let limit = query.limit.clamp(1, 50);

    let total: i64 = sqlx::query("SELECT COUNT(*)::bigint AS total FROM reports WHERE closed = TRUE")
        .fetch_one(&**pool)
        .await?
        .get("total");

    let rows = sqlx::query(
        "
        SELECT id
        FROM reports
        WHERE closed = TRUE
        ORDER BY created DESC, id DESC
        LIMIT $1 OFFSET $2
        ",
    )
    .bind(limit)
    .bind(offset)
    .fetch_all(&**pool)
    .await?;

    let report_ids: Vec<database::models::ids::ReportId> = rows
        .into_iter()
        .map(|row| database::models::ids::ReportId(row.get::<i64, _>("id")))
        .collect();

    let query_reports = database::models::report_item::Report::get_many(&report_ids, &**pool).await?;
    let hits: Vec<crate::models::v2::reports::LegacyReport> = query_reports
        .into_iter()
        .map(|r| crate::models::v2::reports::LegacyReport::from(crate::models::reports::Report::from(r)))
        .collect();

    Ok(HttpResponse::Ok().json(serde_json::json!({
        "hits": hits,
        "total": total,
        "offset": offset,
        "limit": limit,
    })))
}
