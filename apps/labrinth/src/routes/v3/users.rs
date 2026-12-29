use crate::database::redis::RedisPool;
use crate::queue::session::AuthQueue;
use crate::routes::internal::oauth_clients::get_user_clients;
use crate::routes::ApiError;
use crate::services;
use actix_web::{web, HttpRequest, HttpResponse};
use sqlx::PgPool;

pub fn config(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::scope("user")
            .route("{id}", web::get().to(user_get))
            .route("{user_id}/collections", web::get().to(collections_list))
            .route("{user_id}/organizations", web::get().to(orgs_list))
            .route("{id}", web::patch().to(user_edit))
            .route("{id}/oauth_apps", web::get().to(get_user_clients)),
    );
}

async fn user_get(
    req: HttpRequest,
    info: web::Path<(String,)>,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    session_queue: web::Data<AuthQueue>,
) -> Result<HttpResponse, ApiError> {
    let user =
        services::users::user_get(req, info, pool, redis, session_queue).await?;
    Ok(HttpResponse::Ok().json(user))
}

async fn collections_list(
    req: HttpRequest,
    info: web::Path<(String,)>,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    session_queue: web::Data<AuthQueue>,
) -> Result<HttpResponse, ApiError> {
    services::users::collections_list(req, info, pool, redis, session_queue)
        .await
}

async fn orgs_list(
    req: HttpRequest,
    info: web::Path<(String,)>,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    session_queue: web::Data<AuthQueue>,
) -> Result<HttpResponse, ApiError> {
    services::users::orgs_list(req, info, pool, redis, session_queue).await
}

async fn user_edit(
    req: HttpRequest,
    info: web::Path<(String,)>,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    new_user: web::Json<services::users::EditUser>,
    session_queue: web::Data<AuthQueue>,
) -> Result<HttpResponse, ApiError> {
    services::users::user_edit(req, info, new_user, pool, redis, session_queue)
        .await
}
