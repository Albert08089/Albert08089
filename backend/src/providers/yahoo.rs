use reqwest::Client;
use serde::Deserialize;

use crate::error::{AppError, AppResult};
use crate::models::{ChartPoint, SearchHit, StockQuote};
use crate::universe;

const USER_AGENT: &str = "Mozilla/5.0 (compatible; HelioStockTracker/0.1; +https://localhost)";

#[derive(Debug, Deserialize)]
struct SparkResponse {
    spark: SparkBody,
}

#[derive(Debug, Deserialize)]
struct SparkBody {
    result: Option<Vec<SparkItem>>,
}

#[derive(Debug, Deserialize)]
struct SparkItem {
    symbol: String,
    response: Option<Vec<SparkQuote>>,
}

#[derive(Debug, Deserialize)]
struct SparkQuote {
    meta: YahooMeta,
    timestamp: Option<Vec<i64>>,
    indicators: Option<SparkIndicators>,
}

#[derive(Debug, Deserialize)]
struct SparkIndicators {
    quote: Option<Vec<SparkClose>>,
}

#[derive(Debug, Deserialize)]
struct SparkClose {
    close: Option<Vec<Option<f64>>>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct YahooMeta {
    symbol: Option<String>,
    currency: Option<String>,
    exchange_name: Option<String>,
    full_exchange_name: Option<String>,
    long_name: Option<String>,
    short_name: Option<String>,
    regular_market_price: Option<f64>,
    regular_market_change_percent: Option<f64>,
    regular_market_volume: Option<u64>,
    regular_market_day_high: Option<f64>,
    regular_market_day_low: Option<f64>,
    chart_previous_close: Option<f64>,
    previous_close: Option<f64>,
    fifty_two_week_high: Option<f64>,
    fifty_two_week_low: Option<f64>,
}

#[derive(Debug, Deserialize)]
struct ChartResponse {
    chart: ChartBody,
}

#[derive(Debug, Deserialize)]
struct ChartBody {
    result: Option<Vec<ChartResult>>,
    error: Option<YahooError>,
}

#[derive(Debug, Deserialize)]
struct YahooError {
    description: Option<String>,
}

#[derive(Debug, Deserialize)]
struct ChartResult {
    meta: YahooMeta,
    timestamp: Option<Vec<i64>>,
    indicators: Option<ChartIndicators>,
}

#[derive(Debug, Deserialize)]
struct ChartIndicators {
    quote: Option<Vec<ChartQuote>>,
}

#[derive(Debug, Deserialize)]
struct ChartQuote {
    open: Option<Vec<Option<f64>>>,
    high: Option<Vec<Option<f64>>>,
    low: Option<Vec<Option<f64>>>,
    close: Option<Vec<Option<f64>>>,
    volume: Option<Vec<Option<u64>>>,
}

pub struct ChartFetch {
    pub name: String,
    pub currency: String,
    pub interval: String,
    pub points: Vec<ChartPoint>,
}

#[derive(Debug, Deserialize)]
struct QuoteSearchResponse {
    quotes: Option<Vec<YahooSearchQuote>>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct YahooSearchQuote {
    symbol: Option<String>,
    shortname: Option<String>,
    longname: Option<String>,
    quote_type: Option<String>,
    exch_disp: Option<String>,
    sector: Option<String>,
    sector_disp: Option<String>,
}

pub async fn fetch_universe(client: &Client) -> AppResult<Vec<StockQuote>> {
    let mut quotes = Vec::new();
    for chunk in universe::UNIVERSE.chunks(20) {
        let symbols = chunk
            .iter()
            .map(|ticker| ticker.symbol)
            .collect::<Vec<_>>()
            .join(",");
        let url = format!(
            "https://query1.finance.yahoo.com/v7/finance/spark?symbols={symbols}&range=1d&interval=5m"
        );
        let payload: SparkResponse = get_json(client, &url).await?;
        let items = payload
            .spark
            .result
            .ok_or_else(|| AppError::Upstream("Yahoo spark returned no results".into()))?;

        for item in items {
            let Some(ticker) = universe::lookup(&item.symbol) else {
                continue;
            };
            let Some(response) = item.response.and_then(|rows| rows.into_iter().next()) else {
                continue;
            };
            if let Some(quote) = quote_from_spark(ticker.symbol, &response) {
                quotes.push(quote);
            }
        }
    }

    if quotes.is_empty() {
        return Err(AppError::Upstream(
            "Yahoo spark returned no usable quotes".into(),
        ));
    }
    Ok(quotes)
}

pub async fn fetch_symbol_quote(client: &Client, symbol: &str) -> AppResult<StockQuote> {
    let url = format!(
        "https://query1.finance.yahoo.com/v7/finance/spark?symbols={symbol}&range=1d&interval=5m"
    );
    let payload: SparkResponse = get_json(client, &url).await?;
    let item = payload
        .spark
        .result
        .and_then(|rows| rows.into_iter().next())
        .ok_or_else(|| AppError::NotFound(format!("No quote for {symbol}")))?;
    let response = item
        .response
        .and_then(|rows| rows.into_iter().next())
        .ok_or_else(|| AppError::NotFound(format!("No quote for {symbol}")))?;
    quote_from_spark(symbol, &response)
        .ok_or_else(|| AppError::NotFound(format!("No quote for {symbol}")))
}

pub async fn search_quotes(client: &Client, query: &str) -> AppResult<Vec<SearchHit>> {
    let url = format!(
        "https://query1.finance.yahoo.com/v1/finance/search?q={}&quotesCount=8&newsCount=0",
        urlencoding::encode(query)
    );
    let payload: QuoteSearchResponse = get_json(client, &url).await?;
    let mut results = Vec::new();
    for quote in payload.quotes.unwrap_or_default() {
        let Some(hit) = search_hit_from_yahoo(quote) else {
            continue;
        };
        if results.iter().any(|existing: &SearchHit| existing.symbol == hit.symbol) {
            continue;
        }
        results.push(hit);
    }
    let needle = query.trim().to_ascii_uppercase();
    results.sort_by(|a, b| search_rank(a, &needle).cmp(&search_rank(b, &needle)));
    results.truncate(8);
    Ok(results)
}

fn search_rank(hit: &SearchHit, query: &str) -> (u8, u8, u8) {
    let exact = if hit.symbol == query { 0 } else { 1 };
    let equity = if hit.quote_type.as_deref() == Some("EQUITY") {
        0
    } else {
        1
    };
    let listed = if hit.symbol.contains('.') { 1 } else { 0 };
    (exact, equity, listed)
}

pub async fn fetch_chart(client: &Client, symbol: &str, range: &str) -> AppResult<ChartFetch> {
    let (yahoo_range, interval) = map_range(range)?;
    let url = format!(
        "https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?interval={interval}&range={yahoo_range}&includePrePost=false"
    );
    let payload: ChartResponse = get_json(client, &url).await?;
    if let Some(error) = payload.chart.error {
        return Err(AppError::Upstream(
            error
                .description
                .unwrap_or_else(|| "Yahoo chart request failed".into()),
        ));
    }
    let result = payload
        .chart
        .result
        .and_then(|rows| rows.into_iter().next())
        .ok_or_else(|| AppError::NotFound(format!("No chart data for {symbol}")))?;

    let timestamps = result.timestamp.unwrap_or_default();
    let quote = result
        .indicators
        .and_then(|indicators| indicators.quote)
        .and_then(|rows| rows.into_iter().next())
        .unwrap_or(ChartQuote {
            open: None,
            high: None,
            low: None,
            close: None,
            volume: None,
        });
    let closes = quote.close.unwrap_or_default();
    let opens = quote.open.unwrap_or_default();
    let highs = quote.high.unwrap_or_default();
    let lows = quote.low.unwrap_or_default();
    let volumes = quote.volume.unwrap_or_default();

    let mut points = Vec::new();
    for (index, time) in timestamps.iter().enumerate() {
        let Some(close) = closes.get(index).copied().flatten().filter(|value| value.is_finite()) else {
            continue;
        };
        points.push(ChartPoint {
            time: *time,
            open: finite_price(opens.get(index).copied().flatten()),
            high: finite_price(highs.get(index).copied().flatten()),
            low: finite_price(lows.get(index).copied().flatten()),
            close,
            volume: volumes.get(index).copied().flatten(),
        });
    }

    if points.is_empty() {
        return Err(AppError::Upstream(format!(
            "Yahoo chart for {symbol} had no price points"
        )));
    }

    let ticker = universe::lookup(symbol);
    let name = result
        .meta
        .long_name
        .clone()
        .or(result.meta.short_name.clone())
        .or_else(|| ticker.map(|item| item.name.to_string()))
        .unwrap_or_else(|| symbol.to_string());
    let currency = result
        .meta
        .currency
        .clone()
        .unwrap_or_else(|| "USD".to_string());

    Ok(ChartFetch {
        name,
        currency,
        interval: interval.to_string(),
        points,
    })
}

pub fn map_range(range: &str) -> AppResult<(&'static str, &'static str)> {
    match range {
        "1d" => Ok(("1d", "5m")),
        "5d" => Ok(("5d", "15m")),
        "1mo" => Ok(("1mo", "1d")),
        "3mo" => Ok(("3mo", "1d")),
        "1y" => Ok(("1y", "1wk")),
        _ => Err(AppError::BadRequest(
            "range must be one of 1d, 5d, 1mo, 3mo, 1y".into(),
        )),
    }
}

fn search_hit_from_yahoo(quote: YahooSearchQuote) -> Option<SearchHit> {
    let quote_type = quote.quote_type.unwrap_or_default();
    if !matches!(quote_type.as_str(), "EQUITY" | "ETF") {
        return None;
    }
    let symbol = universe::normalize_symbol(quote.symbol.as_deref().unwrap_or(""))?;
    let name = quote
        .longname
        .or(quote.shortname)
        .filter(|value| !value.trim().is_empty())
        .unwrap_or_else(|| symbol.clone());
    Some(SearchHit {
        symbol,
        name,
        exchange: quote.exch_disp.filter(|value| !value.trim().is_empty()),
        sector: quote
            .sector_disp
            .or(quote.sector)
            .filter(|value| !value.trim().is_empty()),
        quote_type: Some(quote_type),
    })
}

fn quote_from_spark(symbol: &str, response: &SparkQuote) -> Option<StockQuote> {
    let sparkline = response
        .indicators
        .as_ref()
        .and_then(|indicators| indicators.quote.as_ref())
        .and_then(|rows| rows.first())
        .and_then(|row| row.close.as_ref())
        .map(|values| {
            values
                .iter()
                .copied()
                .flatten()
                .filter(|value| value.is_finite())
                .collect::<Vec<_>>()
        })
        .unwrap_or_default();
    let _ = response.timestamp.as_ref();
    quote_from_meta(symbol, &response.meta, sparkline)
}

fn quote_from_meta(symbol: &str, meta: &YahooMeta, sparkline: Vec<f64>) -> Option<StockQuote> {
    let ticker = universe::lookup(symbol);
    let price = meta.regular_market_price.filter(|value| value.is_finite())?;
    let previous = meta
        .previous_close
        .or(meta.chart_previous_close)
        .filter(|value| value.is_finite());
    let change = previous.map(|prev| price - prev).unwrap_or(0.0);
    let change_percent = meta
        .regular_market_change_percent
        .filter(|value| value.is_finite())
        .or_else(|| previous.filter(|prev| *prev != 0.0).map(|prev| (change / prev) * 100.0))
        .unwrap_or(0.0);

    Some(StockQuote {
        symbol: meta
            .symbol
            .clone()
            .unwrap_or_else(|| symbol.to_string()),
        name: meta
            .long_name
            .clone()
            .or(meta.short_name.clone())
            .or_else(|| ticker.map(|item| item.name.to_string()))
            .unwrap_or_else(|| symbol.to_string()),
        sector: ticker
            .map(|item| item.sector.to_string())
            .unwrap_or_else(|| "Market".to_string()),
        price,
        change,
        change_percent,
        volume: meta.regular_market_volume.unwrap_or(0),
        day_high: meta.regular_market_day_high,
        day_low: meta.regular_market_day_low,
        previous_close: previous,
        fifty_two_week_high: meta.fifty_two_week_high,
        fifty_two_week_low: meta.fifty_two_week_low,
        market_cap: None,
        currency: meta.currency.clone().unwrap_or_else(|| "USD".to_string()),
        exchange: meta
            .full_exchange_name
            .clone()
            .or(meta.exchange_name.clone()),
        sparkline,
    })
}

fn finite_price(value: Option<f64>) -> Option<f64> {
    value.filter(|price| price.is_finite())
}

async fn get_json<T: for<'de> Deserialize<'de>>(client: &Client, url: &str) -> AppResult<T> {
    let response = client
        .get(url)
        .header("User-Agent", USER_AGENT)
        .header("Accept", "application/json")
        .send()
        .await
        .map_err(|error| AppError::Upstream(format!("Yahoo request failed: {error}")))?;
    if !response.status().is_success() {
        let status = response.status();
        let body = response.text().await.unwrap_or_default();
        let detail = body.chars().take(180).collect::<String>();
        return Err(AppError::Upstream(format!(
            "Yahoo request returned {status}: {detail}"
        )));
    }
    response
        .json::<T>()
        .await
        .map_err(|error| AppError::Upstream(format!("Yahoo response was invalid: {error}")))
}
