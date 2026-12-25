use std::sync::Arc;
use std::time::Duration;

use chrono::Utc;
use futures::stream::{self, StreamExt};
use reqwest::Client;

use crate::cache::TtlCache;
use crate::config::{Config, MarketDataMode};
use crate::demo;
use crate::error::{AppError, AppResult};
use crate::models::{
    fill_missing_ohlc, leaders_from, ChartResponse, NewsResponse, SearchHit, SearchResponse,
    StatusResponse, StockQuote, StocksResponse,
};
use crate::providers::{alphavantage, finnhub, news, yahoo};
use crate::universe;

pub struct AppState {
    pub config: Config,
    pub client: Client,
    quotes: TtlCache<StocksResponse>,
    quote: TtlCache<StockQuote>,
    charts: TtlCache<ChartResponse>,
    news: TtlCache<NewsResponse>,
    search: TtlCache<SearchResponse>,
}

impl AppState {
    pub fn new(config: Config) -> AppResult<Arc<Self>> {
        let client = Client::builder()
            .timeout(Duration::from_secs(12))
            .connect_timeout(Duration::from_secs(6))
            .user_agent("Mozilla/5.0 (compatible; HelioStockTracker/0.1)")
            .build()
            .map_err(|error| AppError::Upstream(format!("HTTP client failed: {error}")))?;
        Ok(Arc::new(Self {
            quotes: TtlCache::new(config.quote_cache_ttl),
            quote: TtlCache::new(config.quote_cache_ttl),
            charts: TtlCache::new(config.chart_cache_ttl),
            news: TtlCache::new(config.news_cache_ttl),
            search: TtlCache::new(config.quote_cache_ttl),
            client,
            config,
        }))
    }
}

pub async fn list_stocks(state: &AppState) -> AppResult<StocksResponse> {
    if let Some(cached) = state.quotes.get("universe") {
        return Ok(cached);
    }
    let response = match state.config.market_data_mode {
        MarketDataMode::Demo => demo::stocks(None),
        MarketDataMode::Live => live_stocks(state).await?,
        MarketDataMode::Auto => match live_stocks(state).await {
            Ok(live) => live,
            Err(error) => demo::stocks(Some(error.to_string())),
        },
    };
    state.quotes.set("universe", response.clone());
    Ok(response)
}

pub async fn get_stock(state: &AppState, raw_symbol: &str) -> AppResult<StockQuote> {
    let symbol = valid_symbol(raw_symbol)?;
    if universe::is_tracked(&symbol) {
        let list = list_stocks(state).await?;
        return list
            .stocks
            .into_iter()
            .find(|stock| stock.symbol == symbol)
            .ok_or_else(|| AppError::NotFound(format!("No quote for {symbol}")));
    }

    let cache_key = format!("quote:{symbol}");
    if let Some(cached) = state.quote.get(&cache_key) {
        return Ok(cached);
    }
    let quote = match state.config.market_data_mode {
        MarketDataMode::Demo => demo::quote(&symbol),
        MarketDataMode::Live => live_quote(state, &symbol).await?,
        MarketDataMode::Auto => match live_quote(state, &symbol).await {
            Ok(live) => live,
            Err(_) => demo::quote(&symbol),
        },
    };
    state.quote.set(cache_key, quote.clone());
    Ok(quote)
}

pub async fn search_stocks(state: &AppState, raw_query: &str) -> AppResult<SearchResponse> {
    let query = normalize_query(raw_query)?;
    let cache_key = format!("search:{}", query.to_ascii_lowercase());
    if let Some(cached) = state.search.get(&cache_key) {
        return Ok(cached);
    }
    let response = match state.config.market_data_mode {
        MarketDataMode::Demo => demo::search(&query, None),
        MarketDataMode::Live => live_search(state, &query).await?,
        MarketDataMode::Auto => match live_search(state, &query).await {
            Ok(live) => live,
            Err(error) => demo::search(&query, Some(error.to_string())),
        },
    };
    state.search.set(cache_key, response.clone());
    Ok(response)
}

pub async fn get_chart(state: &AppState, raw_symbol: &str, range: &str) -> AppResult<ChartResponse> {
    let symbol = valid_symbol(raw_symbol)?;
    yahoo::map_range(range)?;
    let cache_key = format!("{symbol}:{range}");
    if let Some(cached) = state.charts.get(&cache_key) {
        return Ok(cached);
    }
    let mut response = match state.config.market_data_mode {
        MarketDataMode::Demo => demo::chart(&symbol, range, None),
        MarketDataMode::Live => live_chart(state, &symbol, range).await?,
        MarketDataMode::Auto => match live_chart(state, &symbol, range).await {
            Ok(live) => live,
            Err(error) => demo::chart(&symbol, range, Some(error.to_string())),
        },
    };
    fill_missing_ohlc(&mut response.points);
    state.charts.set(cache_key, response.clone());
    Ok(response)
}

pub async fn symbol_news(state: &AppState, raw_symbol: &str) -> AppResult<NewsResponse> {
    let symbol = valid_symbol(raw_symbol)?;
    let cache_key = format!("news:{symbol}");
    if let Some(cached) = state.news.get(&cache_key) {
        return Ok(cached);
    }
    let response = match state.config.market_data_mode {
        MarketDataMode::Demo => demo::news(Some(&symbol), None),
        MarketDataMode::Live => live_symbol_news(state, &symbol).await?,
        MarketDataMode::Auto => match live_symbol_news(state, &symbol).await {
            Ok(live) if !live.items.is_empty() => live,
            Ok(_) => demo::news(Some(&symbol), Some("Live news feeds returned no stories".into())),
            Err(error) => demo::news(Some(&symbol), Some(error.to_string())),
        },
    };
    state.news.set(cache_key, response.clone());
    Ok(response)
}

pub async fn market_news(state: &AppState) -> AppResult<NewsResponse> {
    if let Some(cached) = state.news.get("news:market") {
        return Ok(cached);
    }
    let response = match state.config.market_data_mode {
        MarketDataMode::Demo => demo::news(None, None),
        MarketDataMode::Live => live_market_news(state).await?,
        MarketDataMode::Auto => match live_market_news(state).await {
            Ok(live) if !live.items.is_empty() => live,
            Ok(_) => demo::news(None, Some("Live news feeds returned no stories".into())),
            Err(error) => demo::news(None, Some(error.to_string())),
        },
    };
    state.news.set("news:market", response.clone());
    Ok(response)
}

pub async fn status(state: &AppState) -> AppResult<StatusResponse> {
    let stocks = list_stocks(state).await?;
    Ok(StatusResponse {
        source: stocks.source,
        mode: mode_label(state.config.market_data_mode).to_string(),
        as_of: stocks.as_of,
        tracked_symbols: universe::UNIVERSE.len(),
        fallback_reason: stocks.fallback_reason,
    })
}

async fn live_stocks(state: &AppState) -> AppResult<StocksResponse> {
    match yahoo::fetch_universe(&state.client).await {
        Ok(mut stocks) => {
            fill_missing_names(&mut stocks);
            stocks.sort_by(|a, b| b.change_percent.total_cmp(&a.change_percent));
            Ok(StocksResponse {
                source: "live".to_string(),
                as_of: Utc::now().to_rfc3339(),
                universe: "AI & tech leaders".to_string(),
                fallback_reason: None,
                leaders: leaders_from(&stocks),
                stocks,
            })
        }
        Err(yahoo_error) => {
            if let Some(api_key) = &state.config.alphavantage_api_key {
                let quotes = alphavantage_universe(state, api_key).await?;
                Ok(StocksResponse {
                    source: "live".to_string(),
                    as_of: Utc::now().to_rfc3339(),
                    universe: "AI & tech leaders".to_string(),
                    fallback_reason: Some(format!(
                        "Yahoo Finance unavailable ({yahoo_error}); used Alpha Vantage"
                    )),
                    leaders: leaders_from(&quotes),
                    stocks: quotes,
                })
            } else {
                Err(yahoo_error)
            }
        }
    }
}

async fn alphavantage_universe(state: &AppState, api_key: &str) -> AppResult<Vec<StockQuote>> {
    let mut quotes = Vec::new();
    for ticker in universe::UNIVERSE.iter().take(8) {
        match alphavantage::fetch_quote(&state.client, api_key, ticker.symbol).await {
            Ok(quote) => quotes.push(quote),
            Err(error) => tracing::warn!("Alpha Vantage quote failed for {}: {error}", ticker.symbol),
        }
    }
    if quotes.is_empty() {
        Err(AppError::Upstream(
            "Alpha Vantage returned no quotes".into(),
        ))
    } else {
        quotes.sort_by(|a, b| b.change_percent.total_cmp(&a.change_percent));
        Ok(quotes)
    }
}

async fn live_quote(state: &AppState, symbol: &str) -> AppResult<StockQuote> {
    match yahoo::fetch_symbol_quote(&state.client, symbol).await {
        Ok(mut quote) => {
            if quote.sector == "Market" {
                if let Ok(hits) = yahoo::search_quotes(&state.client, symbol).await {
                    if let Some(hit) = hits.into_iter().find(|hit| hit.symbol == symbol) {
                        if let Some(sector) = hit.sector {
                            quote.sector = sector;
                        }
                        if quote.name == symbol {
                            quote.name = hit.name;
                        }
                    }
                }
            }
            Ok(quote)
        }
        Err(yahoo_error) => {
            if let Some(api_key) = &state.config.alphavantage_api_key {
                alphavantage::fetch_quote(&state.client, api_key, symbol).await
            } else {
                Err(yahoo_error)
            }
        }
    }
}

async fn live_search(state: &AppState, query: &str) -> AppResult<SearchResponse> {
    let mut results = yahoo::search_quotes(&state.client, query).await?;
    merge_universe_matches(query, &mut results);
    if results.is_empty() {
        if let Some(symbol) = universe::normalize_symbol(query) {
            results.insert(
                0,
                SearchHit {
                    name: universe::lookup(&symbol)
                        .map(|ticker| ticker.name.to_string())
                        .unwrap_or_else(|| symbol.clone()),
                    sector: universe::lookup(&symbol).map(|ticker| ticker.sector.to_string()),
                    symbol,
                    exchange: None,
                    quote_type: Some("EQUITY".to_string()),
                },
            );
            results.truncate(8);
        }
    }
    Ok(SearchResponse {
        source: "live".to_string(),
        query: query.to_string(),
        fallback_reason: None,
        results,
    })
}

async fn live_chart(state: &AppState, symbol: &str, range: &str) -> AppResult<ChartResponse> {
    let fetched = yahoo::fetch_chart(&state.client, symbol, range).await?;
    Ok(ChartResponse {
        source: "live".to_string(),
        symbol: symbol.to_string(),
        name: fetched.name,
        range: range.to_string(),
        interval: fetched.interval,
        currency: fetched.currency,
        fallback_reason: None,
        points: fetched.points,
    })
}

async fn live_symbol_news(state: &AppState, symbol: &str) -> AppResult<NewsResponse> {
    let query = match universe::lookup(symbol) {
        Some(ticker) => format!("{symbol} {}", ticker.name),
        None => format!("{symbol} stock"),
    };
    let mut items = Vec::new();
    let mut errors = Vec::new();

    match news::yahoo_search(&state.client, symbol, 12).await {
        Ok(found) => items.extend(found),
        Err(error) => errors.push(error.to_string()),
    }
    match news::yahoo_rss(&state.client, symbol).await {
        Ok(found) => items.extend(found),
        Err(error) => errors.push(error.to_string()),
    }
    if items.len() < 6 {
        match news::google_rss(&state.client, &format!("{query} stock"), Some(symbol)).await {
            Ok(found) => items.extend(found),
            Err(error) => errors.push(error.to_string()),
        }
    }
    if let Some(api_key) = &state.config.finnhub_api_key {
        match finnhub::company_news(&state.client, api_key, symbol).await {
            Ok(found) => items.extend(found),
            Err(error) => tracing::warn!("Finnhub news failed for {symbol}: {error}"),
        }
    }

    let items = news::merge_news(items, 24);
    if items.is_empty() {
        return Err(AppError::Upstream(if errors.is_empty() {
            format!("No news found for {symbol}")
        } else {
            errors.join("; ")
        }));
    }
    Ok(NewsResponse {
        source: "live".to_string(),
        symbol: Some(symbol.to_string()),
        fallback_reason: None,
        items,
    })
}

async fn live_market_news(state: &AppState) -> AppResult<NewsResponse> {
    let stocks = list_stocks(state).await.unwrap_or_else(|_| demo::stocks(None));
    let focus: Vec<String> = stocks
        .stocks
        .iter()
        .take(6)
        .map(|stock| stock.symbol.clone())
        .chain(std::iter::once("NVDA".to_string()))
        .collect();

    let fetched = stream::iter(focus)
        .map(|symbol| {
            let client = state.client.clone();
            async move { news::yahoo_search(&client, &symbol, 5).await }
        })
        .buffer_unordered(4)
        .collect::<Vec<_>>()
        .await;

    let mut items = Vec::new();
    let mut errors = Vec::new();
    for result in fetched {
        match result {
            Ok(found) => items.extend(found),
            Err(error) => errors.push(error.to_string()),
        }
    }
    if items.len() < 8 {
        match news::google_rss(&state.client, "AI stocks OR semiconductor stocks", None).await {
            Ok(found) => items.extend(found),
            Err(error) => errors.push(error.to_string()),
        }
    }
    let items = news::merge_news(items, 30);
    if items.is_empty() {
        return Err(AppError::Upstream(if errors.is_empty() {
            "No market news found".into()
        } else {
            errors.join("; ")
        }));
    }
    Ok(NewsResponse {
        source: "live".to_string(),
        symbol: None,
        fallback_reason: None,
        items,
    })
}

fn valid_symbol(raw: &str) -> AppResult<String> {
    universe::normalize_symbol(raw).ok_or_else(|| AppError::BadRequest("Invalid ticker symbol".into()))
}

fn normalize_query(raw: &str) -> AppResult<String> {
    let query = raw.trim();
    if query.is_empty() {
        return Err(AppError::BadRequest("Search query is required".into()));
    }
    if query.len() > 64 || query.chars().any(|ch| ch.is_control()) {
        return Err(AppError::BadRequest("Invalid search query".into()));
    }
    Ok(query.to_string())
}

fn merge_universe_matches(query: &str, results: &mut Vec<SearchHit>) {
    for hit in universe_matches(query) {
        if results.iter().any(|existing| existing.symbol == hit.symbol) {
            continue;
        }
        results.push(hit);
        if results.len() >= 8 {
            break;
        }
    }
}

fn universe_matches(query: &str) -> Vec<SearchHit> {
    let needle = query.trim().to_ascii_lowercase();
    universe::UNIVERSE
        .iter()
        .filter(|ticker| {
            ticker.symbol.to_ascii_lowercase().contains(&needle)
                || ticker.name.to_ascii_lowercase().contains(&needle)
                || ticker.sector.to_ascii_lowercase().contains(&needle)
        })
        .take(8)
        .map(|ticker| SearchHit {
            symbol: ticker.symbol.to_string(),
            name: ticker.name.to_string(),
            exchange: None,
            sector: Some(ticker.sector.to_string()),
            quote_type: Some("EQUITY".to_string()),
        })
        .collect()
}

fn fill_missing_names(stocks: &mut [StockQuote]) {
    for stock in stocks {
        if let Some(ticker) = universe::lookup(&stock.symbol) {
            if stock.name.trim().is_empty() {
                stock.name = ticker.name.to_string();
            }
            stock.sector = ticker.sector.to_string();
        }
    }
}

fn mode_label(mode: MarketDataMode) -> &'static str {
    match mode {
        MarketDataMode::Auto => "auto",
        MarketDataMode::Live => "live",
        MarketDataMode::Demo => "demo",
    }
}
