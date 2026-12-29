use std::collections::HashMap;

use super::ApiError;
use crate::database::redis::RedisPool;
use crate::routes::v2_reroute::capitalize_first;
use crate::routes::v2_reroute;
use crate::services;
use crate::services::tags::LoaderFieldsEnumQuery;
use actix_web::{get, web, HttpResponse};
use chrono::{DateTime, Utc};
use sqlx::PgPool;

pub fn config(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::scope("tag")
            .service(category_list)
            .service(loader_list)
            .service(game_version_list)
            .service(game_version_latest)
            .service(license_list)
            .service(license_text)
            .service(donation_platform_list)
            .service(report_type_list)
            .service(project_type_list),
    );
}

#[derive(serde::Serialize, serde::Deserialize)]
pub struct CategoryData {
    pub icon: String,
    pub name: String,
    pub project_type: String,
    pub header: String,
}

#[get("category")]
pub async fn category_list(
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
) -> Result<HttpResponse, ApiError> {
    let categories = services::tags::category_list(pool, redis)
        .await?
        .into_iter()
        .map(|c| CategoryData {
            icon: c.icon,
            name: c.name,
            project_type: c.project_type,
            header: c.header,
        })
        .collect::<Vec<_>>();
    Ok(HttpResponse::Ok().json(categories))
}

#[derive(serde::Serialize, serde::Deserialize)]
pub struct LoaderData {
    pub icon: String,
    pub name: String,
    pub supported_project_types: Vec<String>,
}

#[get("loader")]
pub async fn loader_list(
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
) -> Result<HttpResponse, ApiError> {
    let loaders = services::tags::loader_list(pool, redis)
        .await?
        .into_iter()
        .filter(|l| &*l.name != "mrpack")
        .map(|l| {
            let mut supported_project_types = l.supported_project_types;
            // Add generic 'project' type to all loaders, which is the v2 representation of
            // a project type before any versions are set.
            supported_project_types.push("project".to_string());

            if ["innercore", "coreengine"].contains(&&*l.name) {
                supported_project_types.push("modpack".to_string());
            }

            LoaderData {
                icon: l.icon,
                name: l.name,
                supported_project_types,
            }
        })
        .collect::<Vec<_>>();
    Ok(HttpResponse::Ok().json(loaders))
}

#[derive(serde::Serialize, serde::Deserialize)]
pub struct GameVersionQueryData {
    pub version: String,
    pub version_type: String,
    pub date: DateTime<Utc>,
    pub major: bool,
}

#[derive(serde::Deserialize)]
pub struct GameVersionQuery {
    #[serde(rename = "type")]
    type_: Option<String>,
    major: Option<bool>,
}

#[get("game_version/latest")]
pub async fn game_version_latest(
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
) -> Result<HttpResponse, ApiError> {
    let f = services::tags::game_version_latest(pool, redis).await?;
    Ok(HttpResponse::Ok().json(GameVersionQueryData {
        version: f.value,
        version_type: f
            .metadata
            .get("type")
            .and_then(|m| m.as_str())
            .unwrap_or_default()
            .to_string(),
        date: f.created,
        major: f
            .metadata
            .get("major")
            .and_then(|m| m.as_bool())
            .unwrap_or_default(),
    }))
}

#[get("game_version")]
pub async fn game_version_list(
    pool: web::Data<PgPool>,
    query: web::Query<GameVersionQuery>,
    redis: web::Data<RedisPool>,
) -> Result<HttpResponse, ApiError> {
    let mut filters = HashMap::new();
    if let Some(type_) = &query.type_ {
        filters.insert("type".to_string(), serde_json::json!(type_));
    }
    if let Some(major) = query.major {
        filters.insert("major".to_string(), serde_json::json!(major));
    }
    let fields = services::tags::loader_fields_list(
        pool,
        web::Query(LoaderFieldsEnumQuery {
            loader_field: "game_versions".to_string(),
            filters: Some(filters),
        }),
        redis,
    )
    .await?
    .into_iter()
    .map(|f| GameVersionQueryData {
        version: f.value,
        version_type: f
            .metadata
            .get("type")
            .and_then(|m| m.as_str())
            .unwrap_or_default()
            .to_string(),
        date: f.created,
        major: f
            .metadata
            .get("major")
            .and_then(|m| m.as_bool())
            .unwrap_or_default(),
    })
    .collect::<Vec<_>>();
    Ok(HttpResponse::Ok().json(fields))
}

#[derive(serde::Serialize)]
pub struct License {
    pub short: String,
    pub name: String,
}

#[get("license")]
pub async fn license_list() -> HttpResponse {
    let licenses = services::tags::license_list()
        .await
        .into_iter()
        .map(|l| License {
            short: l.short,
            name: l.name,
        })
        .collect::<Vec<_>>();
    HttpResponse::Ok().json(licenses)
}

#[derive(serde::Serialize)]
pub struct LicenseText {
    pub title: String,
    pub body: String,
}

#[get("license/{id}")]
pub async fn license_text(
    params: web::Path<(String,)>,
) -> Result<HttpResponse, ApiError> {
    match services::tags::license_text(params).await {
        Ok(license) => Ok(HttpResponse::Ok().json(LicenseText {
            title: license.title,
            body: license.body,
        })),
        Err(err) => v2_reroute::flatten_404_error(err),
    }
}

#[derive(serde::Serialize, serde::Deserialize, PartialEq, Eq, Debug)]
pub struct DonationPlatformQueryData {
    // The difference between name and short is removed in v3.
    // Now, the 'id' becomes the name, and the 'name' is removed (the frontend uses the id as the name)
    // pub short: String,
    pub short: String,
    pub name: String,
}

#[get("donation_platform")]
pub async fn donation_platform_list(
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
) -> Result<HttpResponse, ApiError> {
    match services::tags::link_platform_list(pool, redis).await {
        Ok(platforms) => {
            let platforms = platforms
                .into_iter()
                .filter_map(|p| {
                    if p.donation {
                        Some(DonationPlatformQueryData {
                            // Short vs name is no longer a recognized difference in v3.
                            // We capitalize to recreate the old behavior, with some special handling.
                            // This may result in different behaviour for platforms added after the v3 migration.
                            name: match p.name.as_str() {
                                "bmac" => "Buy Me A Coffee".to_string(),
                                "github" => "GitHub Sponsors".to_string(),
                                "ko-fi" => "Ko-fi".to_string(),
                                "paypal" => "PayPal".to_string(),
                                // Otherwise, capitalize it
                                _ => capitalize_first(&p.name),
                            },
                            short: p.name,
                        })
                    } else {
                        None
                    }
                })
                .collect::<Vec<_>>();
            Ok(HttpResponse::Ok().json(platforms))
        }
        Err(err) => v2_reroute::flatten_404_error(err),
    }
}

#[get("report_type")]
pub async fn report_type_list(
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
) -> Result<HttpResponse, ApiError> {
    // This returns a list of strings directly, so we don't need to convert to v2 format.
    match services::tags::report_type_list(pool, redis).await {
        Ok(results) => Ok(HttpResponse::Ok().json(results)),
        Err(err) => v2_reroute::flatten_404_error(err),
    }
}

#[get("project_type")]
pub async fn project_type_list(
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
) -> Result<HttpResponse, ApiError> {
    // This returns a list of strings directly, so we don't need to convert to v2 format.
    match services::tags::project_type_list(pool, redis).await {
        Ok(results) => Ok(HttpResponse::Ok().json(results)),
        Err(err) => v2_reroute::flatten_404_error(err),
    }
}

