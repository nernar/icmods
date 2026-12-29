use crate::database::redis::RedisPool;
use crate::queue::session::AuthQueue;
use crate::routes::ApiError;
use crate::services;
use actix_web::{web, HttpRequest, HttpResponse};
use sqlx::PgPool;

pub fn config(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::scope("project")
            .route("{id}/organization", web::get().to(project_get_organization))
            .service(
                web::scope("{project_id}")
                    .route("members", web::get().to(team_members_get_project)),
            ),
    );
}

async fn project_get_organization(
    req: HttpRequest,
    info: web::Path<(String,)>,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    session_queue: web::Data<AuthQueue>,
) -> Result<HttpResponse, ApiError> {
    services::projects::project_get_organization(
        req,
        info,
        pool,
        redis,
        session_queue,
    )
    .await
}

async fn team_members_get_project(
    req: HttpRequest,
    info: web::Path<(String,)>,
    pool: web::Data<PgPool>,
    redis: web::Data<RedisPool>,
    session_queue: web::Data<AuthQueue>,
) -> Result<HttpResponse, ApiError> {
    let members = services::teams::team_members_get_project(
        req,
        info,
        pool,
        redis,
        session_queue,
    )
    .await?;
    Ok(HttpResponse::Ok().json(members))
}
