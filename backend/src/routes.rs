use std::sync::Arc;

use axum::extract::{Path, Query, State};
use axum::routing::get;
use axum::{Json, Router};
use serde::Deserialize;
use tower_http::cors::{Any, CorsLayer};
use tower_http::trace::TraceLayer;

use crate::config::Config;
use crate::error::AppResult;
use crate::models::{
    ChartResponse, HealthResponse, NewsResponse, SearchResponse, StatusResponse, StockQuote,
    StocksResponse,
};
use crate::service::{self, AppState};

#[derive(Debug, Deserialize)]
pub struct ChartQuery {
    range: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct SearchQuery {
    q: Option<String>,
}

pub fn router(state: Arc<AppState>, config: &Config) -> Router {
    let cors = cors_layer(config);
    Router::new()
        .route("/health", get(health))
        .route("/api/status", get(status))
        .route("/api/search", get(search))
        .route("/api/stocks", get(stocks))
        .route("/api/stocks/:symbol", get(stock))
        .route("/api/stocks/:symbol/chart", get(chart))
        .route("/api/stocks/:symbol/news", get(stock_news))
        .route("/api/news", get(news))
        .layer(TraceLayer::new_for_http())
        .layer(cors)
        .with_state(state)
}

fn cors_layer(config: &Config) -> CorsLayer {
    let allow_any = config
        .frontend_origins
        .iter()
        .any(|origin| origin == "*");
    let origins = config
        .frontend_origins
        .iter()
        .filter(|origin| origin.as_str() != "*")
        .filter_map(|origin| origin.parse().ok())
        .collect::<Vec<_>>();
    if allow_any || origins.is_empty() {
        CorsLayer::new()
            .allow_origin(Any)
            .allow_methods(Any)
            .allow_headers(Any)
    } else {
        CorsLayer::new()
            .allow_origin(origins)
            .allow_methods(Any)
            .allow_headers(Any)
    }
}

async fn health(State(state): State<Arc<AppState>>) -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok".to_string(),
        mode: match state.config.market_data_mode {
            crate::config::MarketDataMode::Auto => "auto",
            crate::config::MarketDataMode::Live => "live",
            crate::config::MarketDataMode::Demo => "demo",
        }
        .to_string(),
        finnhub_configured: state.config.finnhub_api_key.is_some(),
        alphavantage_configured: state.config.alphavantage_api_key.is_some(),
    })
}

async fn status(State(state): State<Arc<AppState>>) -> AppResult<Json<StatusResponse>> {
    Ok(Json(service::status(&state).await?))
}

async fn search(
    State(state): State<Arc<AppState>>,
    Query(query): Query<SearchQuery>,
) -> AppResult<Json<SearchResponse>> {
    Ok(Json(
        service::search_stocks(&state, query.q.as_deref().unwrap_or("")).await?,
    ))
}

async fn stocks(State(state): State<Arc<AppState>>) -> AppResult<Json<StocksResponse>> {
    Ok(Json(service::list_stocks(&state).await?))
}

async fn stock(
    State(state): State<Arc<AppState>>,
    Path(symbol): Path<String>,
) -> AppResult<Json<StockQuote>> {
    Ok(Json(service::get_stock(&state, &symbol).await?))
}

async fn chart(
    State(state): State<Arc<AppState>>,
    Path(symbol): Path<String>,
    Query(query): Query<ChartQuery>,
) -> AppResult<Json<ChartResponse>> {
    let range = query.range.unwrap_or_else(|| "1d".to_string());
    Ok(Json(service::get_chart(&state, &symbol, &range).await?))
}

async fn stock_news(
    State(state): State<Arc<AppState>>,
    Path(symbol): Path<String>,
) -> AppResult<Json<NewsResponse>> {
    Ok(Json(service::symbol_news(&state, &symbol).await?))
}

async fn news(State(state): State<Arc<AppState>>) -> AppResult<Json<NewsResponse>> {
    Ok(Json(service::market_news(&state).await?))
}
