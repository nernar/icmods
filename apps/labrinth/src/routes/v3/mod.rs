pub use super::ApiError;
use crate::util::cors::default_cors;
use actix_web::web;

pub mod analytics_get;
pub mod collections;
pub mod images;
pub mod organizations;
pub mod payouts;
pub mod projects;
pub mod tags;
pub mod teams;
pub mod users;

pub fn config(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::scope("v3")
            .wrap(default_cors())
            .configure(analytics_get::config)
            .configure(collections::config)
            .configure(images::config)
            .configure(organizations::config)
            .configure(projects::config)
            .configure(tags::config)
            .configure(teams::config)
            .configure(users::config)
            .configure(payouts::config),
    );
}
