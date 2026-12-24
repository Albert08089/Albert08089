mod cache;
mod config;
mod demo;
mod error;
mod models;
mod providers;
mod routes;
mod service;
mod universe;

use config::Config;
use service::AppState;
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() {
    dotenvy::dotenv().ok();
    tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::try_from_default_env().unwrap_or_else(|_| "info".into()))
        .init();

    let config = Config::from_env();
    let addr = format!("{}:{}", config.host, config.port);
    let state = AppState::new(config.clone()).expect("failed to build application state");
    let app = routes::router(state, &config);

    let listener = tokio::net::TcpListener::bind(&addr)
        .await
        .unwrap_or_else(|error| panic!("failed to bind {addr}: {error}"));
    tracing::info!("stock tracker API listening on http://{addr}");
    axum::serve(listener, app)
        .await
        .expect("server error");
}
