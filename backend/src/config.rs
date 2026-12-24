use std::env;
use std::time::Duration;

#[derive(Clone, Debug)]
pub struct Config {
    pub host: String,
    pub port: u16,
    pub frontend_origins: Vec<String>,
    pub market_data_mode: MarketDataMode,
    pub finnhub_api_key: Option<String>,
    pub alphavantage_api_key: Option<String>,
    pub quote_cache_ttl: Duration,
    pub chart_cache_ttl: Duration,
    pub news_cache_ttl: Duration,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum MarketDataMode {
    Auto,
    Live,
    Demo,
}

impl Config {
    pub fn from_env() -> Self {
        let frontend_origins = env::var("FRONTEND_ORIGIN")
            .unwrap_or_else(|_| "http://localhost:3000,http://127.0.0.1:3000".to_string())
            .split(',')
            .map(|value| value.trim().to_string())
            .filter(|value| !value.is_empty())
            .collect();

        Self {
            host: env::var("HOST").unwrap_or_else(|_| "0.0.0.0".to_string()),
            port: env::var("PORT")
                .ok()
                .and_then(|value| value.parse().ok())
                .unwrap_or(8080),
            frontend_origins,
            market_data_mode: parse_mode(&env::var("MARKET_DATA_MODE").unwrap_or_default()),
            finnhub_api_key: optional_secret("FINNHUB_API_KEY"),
            alphavantage_api_key: optional_secret("ALPHAVANTAGE_API_KEY"),
            quote_cache_ttl: Duration::from_secs(parse_u64("QUOTE_CACHE_SECS", 30)),
            chart_cache_ttl: Duration::from_secs(parse_u64("CHART_CACHE_SECS", 60)),
            news_cache_ttl: Duration::from_secs(parse_u64("NEWS_CACHE_SECS", 300)),
        }
    }
}

fn parse_mode(value: &str) -> MarketDataMode {
    match value.trim().to_ascii_lowercase().as_str() {
        "live" => MarketDataMode::Live,
        "demo" => MarketDataMode::Demo,
        _ => MarketDataMode::Auto,
    }
}

fn optional_secret(name: &str) -> Option<String> {
    env::var(name)
        .ok()
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty())
}

fn parse_u64(name: &str, default: u64) -> u64 {
    env::var(name)
        .ok()
        .and_then(|value| value.parse().ok())
        .unwrap_or(default)
}
