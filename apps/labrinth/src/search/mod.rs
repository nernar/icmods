use crate::models::error::ApiError;
use crate::models::projects::SearchRequest;
use actix_web::http::StatusCode;
use actix_web::HttpResponse;
use chrono::{DateTime, Utc};
use meilisearch_sdk::client::Client;
use meilisearch_sdk::indexes::Index;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::{HashMap, HashSet};
use std::fmt::Write;
use thiserror::Error;

pub mod indexing;

#[derive(Error, Debug)]
pub enum SearchError {
    #[error("MeiliSearch Error: {0}")]
    MeiliSearch(#[from] meilisearch_sdk::errors::Error),
    #[error("Error while serializing or deserializing JSON: {0}")]
    Serde(#[from] serde_json::Error),
    #[error("Error while parsing an integer: {0}")]
    IntParsing(#[from] std::num::ParseIntError),
    #[error("Error while formatting strings: {0}")]
    FormatError(#[from] std::fmt::Error),
    #[error("Environment Error")]
    Env(#[from] dotenvy::Error),
    #[error("Invalid index to sort by: {0}")]
    InvalidIndex(String),
}

impl actix_web::ResponseError for SearchError {
    fn status_code(&self) -> StatusCode {
        match self {
            SearchError::Env(..) => StatusCode::INTERNAL_SERVER_ERROR,
            SearchError::MeiliSearch(..) => StatusCode::BAD_REQUEST,
            SearchError::Serde(..) => StatusCode::BAD_REQUEST,
            SearchError::IntParsing(..) => StatusCode::BAD_REQUEST,
            SearchError::InvalidIndex(..) => StatusCode::BAD_REQUEST,
            SearchError::FormatError(..) => StatusCode::BAD_REQUEST,
        }
    }

    fn error_response(&self) -> HttpResponse {
        HttpResponse::build(self.status_code()).json(ApiError {
            error: match self {
                SearchError::Env(..) => "environment_error",
                SearchError::MeiliSearch(..) => "meilisearch_error",
                SearchError::Serde(..) => "invalid_input",
                SearchError::IntParsing(..) => "invalid_input",
                SearchError::InvalidIndex(..) => "invalid_input",
                SearchError::FormatError(..) => "invalid_input",
            },
            description: self.to_string(),
        })
    }
}

#[derive(Debug, Clone)]
pub struct SearchConfig {
    pub address: String,
    pub key: String,
    pub meta_namespace: String,
}

impl SearchConfig {
    // Panics if the environment variables are not set,
    // but these are already checked for on startup.
    pub fn new(meta_namespace: Option<String>) -> Self {
        let address =
            dotenvy::var("MEILISEARCH_ADDR").expect("MEILISEARCH_ADDR not set");
        let key =
            dotenvy::var("MEILISEARCH_KEY").expect("MEILISEARCH_KEY not set");

        Self {
            address,
            key,
            meta_namespace: meta_namespace.unwrap_or_default(),
        }
    }

    pub fn make_client(
        &self,
    ) -> Result<Client, meilisearch_sdk::errors::Error> {
        Client::new(self.address.as_str(), Some(self.key.as_str()))
    }

    // Next: true if we want the next index (we are preparing the next swap), false if we want the current index (searching)
    pub fn get_index_name(&self, index: &str, next: bool) -> String {
        let alt = if next { "_alt" } else { "" };
        format!("{}_{}_{}", self.meta_namespace, index, alt)
    }
}

pub fn default_ai_usage() -> String {
    "none".to_string()
}

/// A project document used for uploading projects to MeiliSearch's indices.
/// This contains some extra data that is not returned by search results.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct UploadSearchProject {
    pub version_id: String,
    pub project_id: String,
    //
    pub project_types: Vec<String>,
    pub slug: Option<String>,
    pub author: String,
    pub name: String,
    pub summary: String,
    pub categories: Vec<String>,
    pub display_categories: Vec<String>,
    pub follows: i32,
    pub downloads: i32,
    pub icon_url: Option<String>,
    pub license: String,
    pub gallery: Vec<String>,
    pub featured_gallery: Option<String>,
    /// RFC 3339 formatted creation date of the project
    pub date_created: DateTime<Utc>,
    /// Unix timestamp of the creation date of the project
    pub created_timestamp: i64,
    /// RFC 3339 formatted date/time of last major modification (update)
    pub date_modified: DateTime<Utc>,
    /// Unix timestamp of the last major modification
    pub modified_timestamp: i64,
    pub open_source: bool,
    pub is_exclusive: bool,
    pub has_native_libs: bool,
    pub ai_usage: String,
    pub project_game_versions: Vec<String>,
    pub recent_downloads: i64,
    pub recent_activity_timestamp: i64,
    pub color: Option<u32>,

    // Hidden fields to get the Project model out of the search results.
    pub loaders: Vec<String>, // Search uses loaders as categories- this is purely for the Project model.
    pub project_loader_fields: HashMap<String, Vec<serde_json::Value>>, // Aggregation of loader_fields from all versions of the project, allowing for reconstruction of the Project model.

    #[serde(flatten)]
    pub loader_fields: HashMap<String, Vec<serde_json::Value>>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct SearchResults {
    pub hits: Vec<ResultSearchProject>,
    pub page: usize,
    pub hits_per_page: usize,
    pub total_hits: usize,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ResultSearchProject {
    pub version_id: String,
    pub project_id: String,
    pub project_types: Vec<String>,
    pub slug: Option<String>,
    pub author: String,
    pub name: String,
    pub summary: String,
    pub categories: Vec<String>,
    pub display_categories: Vec<String>,
    pub downloads: i32,
    pub follows: i32,
    pub icon_url: Option<String>,
    /// RFC 3339 formatted creation date of the project
    pub date_created: String,
    /// RFC 3339 formatted modification date of the project
    pub date_modified: String,
    pub license: String,
    pub gallery: Vec<String>,
    pub featured_gallery: Option<String>,
    pub color: Option<u32>,
    #[serde(default)]
    pub is_exclusive: bool,
    #[serde(default)]
    pub has_native_libs: bool,
    #[serde(default = "default_ai_usage")]
    pub ai_usage: String,
    #[serde(default)]
    pub project_game_versions: Vec<String>,
    #[serde(default, skip_serializing)]
    pub recent_downloads: i64,
    #[serde(default, skip_serializing)]
    pub recent_activity_timestamp: i64,
    #[serde(default)]
    pub outdated: bool,

    // Hidden fields to get the Project model out of the search results.
    pub loaders: Vec<String>, // Search uses loaders as categories- this is purely for the Project model.
    pub project_loader_fields: HashMap<String, Vec<serde_json::Value>>, // Aggregation of loader_fields from all versions of the project, allowing for reconstruction of the Project model.

    #[serde(flatten)]
    pub loader_fields: HashMap<String, Vec<serde_json::Value>>,
}

#[derive(Copy, Clone, Debug, Eq, PartialEq)]
enum OutdatedMode {
    All,
    Only,
    Exclude,
}

pub fn get_sort_index(
    config: &SearchConfig,
    index: &str,
) -> Result<(String, [&'static str; 1]), SearchError> {
    let projects_name = config.get_index_name("projects", false);
    let projects_filtered_name =
        config.get_index_name("projects_filtered", false);
    Ok(match index {
        "relevance" => (projects_name, ["recent_downloads:desc"]),
        "downloads" => (projects_filtered_name, ["downloads:desc"]),
        "follows" => (projects_name, ["follows:desc"]),
        "updated" => (projects_name, ["date_modified:desc"]),
        "newest" => (projects_name, ["date_created:desc"]),
        i => return Err(SearchError::InvalidIndex(i.to_string())),
    })
}

fn escape_filter_value(val: &str) -> String {
    val.replace('\\', "\\\\").replace('"', "\\\"")
}

fn combine_filters(a: &str, b: &str) -> String {
    match (a.is_empty(), b.is_empty()) {
        (true, true) => String::new(),
        (false, true) => a.to_string(),
        (true, false) => b.to_string(),
        (false, false) => format!("({a}) AND ({b})"),
    }
}

fn parse_outdated_facet(facet: &str) -> Option<OutdatedMode> {
    let compact: String = facet.chars().filter(|c| !c.is_whitespace()).collect();
    if compact.eq_ignore_ascii_case("outdated:true")
        || compact.eq_ignore_ascii_case("outdated=true")
        || compact.eq_ignore_ascii_case("outdated!=false")
    {
        return Some(OutdatedMode::Only);
    }
    if compact.eq_ignore_ascii_case("outdated!=true")
        || compact.eq_ignore_ascii_case("outdated:false")
        || compact.eq_ignore_ascii_case("outdated=false")
    {
        return Some(OutdatedMode::Exclude);
    }
    None
}

async fn count_hits(
    meilisearch_index: &Index,
    query_text: &str,
    filter: &str,
) -> Result<usize, SearchError> {
    let mut query = meilisearch_index.search();
    query
        .with_page(1)
        .with_hits_per_page(0)
        .with_query(query_text);
    if !filter.is_empty() {
        query.with_filter(filter);
    }
    let res = query.execute::<serde_json::Value>().await?;
    Ok(res.total_hits.or(res.estimated_total_hits).unwrap_or(0))
}

async fn fetch_slice(
    meilisearch_index: &Index,
    query_text: &str,
    filter: &str,
    sort: &[&str],
    slice_offset: usize,
    slice_limit: usize,
) -> Result<Vec<ResultSearchProject>, SearchError> {
    if slice_limit == 0 {
        return Ok(Vec::new());
    }
    let mut query = meilisearch_index.search();
    query
        .with_offset(slice_offset)
        .with_limit(slice_limit)
        .with_query(query_text)
        .with_sort(sort);
    if !filter.is_empty() {
        query.with_filter(filter);
    }
    let res = query.execute::<ResultSearchProject>().await?;
    Ok(res.hits.into_iter().map(|r| r.result).collect())
}

struct BucketCursor {
    filter: String,
    sort: Vec<&'static str>,
    items: Vec<ResultSearchProject>,
    next_index: usize,
    fetched_offset: usize,
    exhausted: bool,
    chunk_size: usize,
}

impl BucketCursor {
    fn new(filter: String, sort: Vec<&'static str>, chunk_size: usize) -> Self {
        Self {
            filter,
            sort,
            items: Vec::new(),
            next_index: 0,
            fetched_offset: 0,
            exhausted: false,
            chunk_size: chunk_size.max(25),
        }
    }

    async fn next_unique(
        &mut self,
        index: &Index,
        seen: &mut HashSet<String>,
    ) -> Result<Option<ResultSearchProject>, SearchError> {
        loop {
            while self.next_index < self.items.len() {
                let candidate = self.items[self.next_index].clone();
                self.next_index += 1;
                if seen.insert(candidate.project_id.clone()) {
                    return Ok(Some(candidate));
                }
            }
            if self.exhausted {
                return Ok(None);
            }
            let batch = fetch_slice(
                index,
                "",
                &self.filter,
                &self.sort,
                self.fetched_offset,
                self.chunk_size,
            )
            .await?;
            let batch_len = batch.len();
            self.fetched_offset += batch_len;
            self.next_index = 0;
            self.items = batch;
            if batch_len < self.chunk_size {
                self.exhausted = true;
            }
            if batch_len == 0 {
                return Ok(None);
            }
        }
    }
}

/// Builds the repeating 2-1-2 relevance ordering for a single tier:
/// 2 most downloaded (last + current month), 1 exclusive, 2 recently updated/published.
async fn build_relevance_tier(
    meilisearch_index: &Index,
    tier_filter: &str,
    needed: usize,
) -> Result<Vec<ResultSearchProject>, SearchError> {
    if needed == 0 {
        return Ok(Vec::new());
    }
    let chunk_size = needed.clamp(50, 200);
    let mut bucket_downloads = BucketCursor::new(
        tier_filter.to_string(),
        vec!["recent_downloads:desc", "downloads:desc"],
        chunk_size,
    );
    let mut bucket_exclusive = BucketCursor::new(
        combine_filters(tier_filter, "is_exclusive = true"),
        vec!["recent_downloads:desc", "downloads:desc"],
        chunk_size,
    );
    let mut bucket_recent = BucketCursor::new(
        tier_filter.to_string(),
        vec!["recent_activity_timestamp:desc", "date_modified:desc"],
        chunk_size,
    );

    let pattern = [0u8, 0u8, 1u8, 2u8, 2u8];
    let mut seen = HashSet::new();
    let mut ordered = Vec::with_capacity(needed);

    while ordered.len() < needed {
        let before = ordered.len();
        for slot in pattern {
            if ordered.len() >= needed {
                break;
            }
            let next_item = match slot {
                0 => bucket_downloads.next_unique(meilisearch_index, &mut seen).await?,
                1 => bucket_exclusive.next_unique(meilisearch_index, &mut seen).await?,
                _ => bucket_recent.next_unique(meilisearch_index, &mut seen).await?,
            };
            if let Some(item) = next_item {
                ordered.push(item);
            }
        }
        if ordered.len() == before {
            break;
        }
    }

    Ok(ordered)
}

pub async fn search_for_project(
    info: &SearchRequest,
    config: &SearchConfig,
) -> Result<SearchResults, SearchError> {
    let client = Client::new(&*config.address, Some(&*config.key))?;

    let offset: usize = info.offset.as_deref().unwrap_or("0").parse()?;
    let index = info.index.as_deref().unwrap_or("relevance");
    let limit = info
        .limit
        .as_deref()
        .unwrap_or("10")
        .parse::<usize>()?
        .clamp(1, 100);

    let sort = get_sort_index(config, index)?;
    let meilisearch_index = client.get_index(sort.0).await?;

    let query_text = info.query.as_deref().unwrap_or_default().trim();
    let target_version = info
        .target_version
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());

    let mut outdated_mode = match info
        .outdated
        .as_deref()
        .map(|s| s.trim().to_ascii_lowercase())
        .as_deref()
    {
        Some("only") | Some("true") => OutdatedMode::Only,
        Some("exclude") | Some("false") => OutdatedMode::Exclude,
        _ => OutdatedMode::All,
    };

    let mut base_filter = String::new();
    if let Some(new_filters) = info.new_filters.as_deref() {
        base_filter = new_filters.to_string();
    } else {
        let facets = if let Some(facets) = &info.facets {
            Some(serde_json::from_str::<Vec<Vec<Value>>>(facets)?)
        } else {
            None
        };

        let extra_filters = match (info.filters.as_deref(), info.version.as_deref()) {
            (Some(f), Some(v)) => format!("({f}) AND ({v})"),
            (Some(f), None) => f.to_string(),
            (None, Some(v)) => v.to_string(),
            (None, None) => String::new(),
        };

        if let Some(facets) = facets {
            let mut outer_parts: Vec<String> = Vec::new();
            for facet_outer_list in facets {
                let mut or_parts: Vec<String> = Vec::new();
                for facet_value in facet_outer_list {
                    let inner_list: Vec<String> = if facet_value.is_array() {
                        serde_json::from_value(facet_value).unwrap_or_default()
                    } else {
                        vec![serde_json::from_value(facet_value).unwrap_or_default()]
                    };

                    let mut and_parts: Vec<String> = Vec::new();
                    for facet in inner_list {
                        if let Some(parsed_mode) = parse_outdated_facet(&facet) {
                            outdated_mode = parsed_mode;
                            continue;
                        }
                        if !facet.trim().is_empty() {
                            and_parts.push(facet.replace(':', " = "));
                        }
                    }

                    if !and_parts.is_empty() {
                        or_parts.push(format!("({})", and_parts.join(" AND ")));
                    }
                }
                if !or_parts.is_empty() {
                    outer_parts.push(format!("({})", or_parts.join(" OR ")));
                }
            }

            if !outer_parts.is_empty() {
                base_filter = format!("({})", outer_parts.join(" AND "));
            }

            if !extra_filters.is_empty() {
                if !base_filter.is_empty() {
                    write!(base_filter, " AND ({extra_filters})")?;
                } else {
                    base_filter = extra_filters;
                }
            }
        } else {
            base_filter = extra_filters;
        }
    }

    let version_tiers: Vec<String> = if let Some(tv) = target_version {
        let escaped = escape_filter_value(tv);
        let supported = format!("project_game_versions = \"{escaped}\"");
        let outdated = format!("NOT (project_game_versions = \"{escaped}\")");
        match outdated_mode {
            OutdatedMode::All => vec![supported, outdated],
            OutdatedMode::Only => vec![outdated],
            OutdatedMode::Exclude => vec![supported],
        }
    } else {
        vec![String::new()]
    };

    let page = offset / limit + 1;
    let window_end = offset + limit;
    let mut collected_hits: Vec<ResultSearchProject> = Vec::new();
    let mut total_hits: usize = 0;
    let mut tier_start: usize = 0;

    if index == "relevance" {
        let is_browse = query_text.is_empty();
        // Order: normal supported -> vibecode supported -> normal outdated -> vibecode outdated.
        let mut relevance_tiers: Vec<String> = Vec::new();
        for ver_filter in &version_tiers {
            let base_ver = combine_filters(&base_filter, ver_filter);
            relevance_tiers.push(combine_filters(&base_ver, "ai_usage != \"vibecode\""));
            relevance_tiers.push(combine_filters(&base_ver, "ai_usage = \"vibecode\""));
        }

        for tier_filter in relevance_tiers {
            let tier_total = count_hits(&meilisearch_index, query_text, &tier_filter).await?;
            let tier_end = tier_start + tier_total;
            total_hits += tier_total;

            if tier_total > 0 && tier_end > offset && tier_start < window_end {
                let local_start = offset.saturating_sub(tier_start);
                let local_end = window_end.min(tier_end) - tier_start;
                let local_len = local_end.saturating_sub(local_start);

                if is_browse {
                    let ordered =
                        build_relevance_tier(&meilisearch_index, &tier_filter, local_end).await?;
                    if local_start < ordered.len() {
                        let end = ordered.len().min(local_end);
                        collected_hits.extend(ordered[local_start..end].iter().cloned());
                    }
                } else {
                    let mut slice = fetch_slice(
                        &meilisearch_index,
                        query_text,
                        &tier_filter,
                        &["recent_downloads:desc", "downloads:desc"],
                        local_start,
                        local_len,
                    )
                    .await?;
                    collected_hits.append(&mut slice);
                }
            }

            tier_start = tier_end;
        }
    } else {
        for ver_filter in &version_tiers {
            let tier_filter = combine_filters(&base_filter, ver_filter);
            let tier_total = count_hits(&meilisearch_index, query_text, &tier_filter).await?;
            let tier_end = tier_start + tier_total;
            total_hits += tier_total;

            if tier_total > 0 && tier_end > offset && tier_start < window_end {
                let local_start = offset.saturating_sub(tier_start);
                let local_end = window_end.min(tier_end) - tier_start;
                let local_len = local_end.saturating_sub(local_start);
                let mut slice = fetch_slice(
                    &meilisearch_index,
                    query_text,
                    &tier_filter,
                    &sort.1,
                    local_start,
                    local_len,
                )
                .await?;
                collected_hits.append(&mut slice);
            }

            tier_start = tier_end;
        }
    }

    if let Some(tv) = target_version {
        for hit in &mut collected_hits {
            hit.outdated = !hit.project_game_versions.iter().any(|v| v == tv);
        }
    } else {
        for hit in &mut collected_hits {
            hit.outdated = false;
        }
    }

    Ok(SearchResults {
        hits: collected_hits,
        page,
        hits_per_page: limit,
        total_hits,
    })
}
