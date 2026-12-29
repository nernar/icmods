use crate::database::redis::RedisPool;
use crate::routes::ApiError;
use crate::services;
use actix_web::{web, HttpResponse};
use sqlx::PgPool;

pub fn config(cfg: &mut web::ServiceConfig) {
    cfg.route("loader_field", web::get().to(loader_fields_list))
        .route("link_platform", web::get().to(link_platform_list));
}

async fn loader_fields_list(
    pool: web::Data<PgPool>,
    query: web::Query<services::tags::LoaderFieldsEnumQuery>,
    redis: web::Data<RedisPool>,
) -> Result<HttpResponse, ApiError> {
    let results = services::tags::loader_fields_list(pool, query, redis).await?;
    Ok(HttpResponse::Ok().json(results))
}

async fn link_platform_list(
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
) -> Result<HttpResponse, ApiError> {
    let results = services::tags::link_platform_list(pool, redis).await?;
    Ok(HttpResponse::Ok().json(results))
}
