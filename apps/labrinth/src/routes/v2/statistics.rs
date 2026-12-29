use crate::routes::{v2_reroute, ApiError};
use crate::services;
use actix_web::{get, web, HttpResponse};
use sqlx::PgPool;

pub fn config(cfg: &mut web::ServiceConfig) {
    cfg.service(get_stats);
}

#[derive(serde::Serialize)]
pub struct V2Stats {
    pub projects: Option<i64>,
    pub versions: Option<i64>,
    pub authors: Option<i64>,
    pub files: Option<i64>,
}

#[get("statistics")]
pub async fn get_stats(
    pool: web::Data<PgPool>,
) -> Result<HttpResponse, ApiError> {
    match services::statistics::get_stats(pool).await {
        Ok(stats) => {
            let stats = V2Stats {
                projects: stats.projects,
                versions: stats.versions,
                authors: stats.authors,
                files: stats.files,
            };
            Ok(HttpResponse::Ok().json(stats))
        }
        Err(err) => v2_reroute::flatten_404_error(err),
    }
}
