use reqwest::Client;
use serde::Deserialize;

use crate::error::{AppError, AppResult};
use crate::models::StockQuote;
use crate::universe;

#[derive(Debug, Deserialize)]
struct GlobalQuoteResponse {
    #[serde(rename = "Global Quote")]
    quote: Option<GlobalQuote>,
}

#[derive(Debug, Deserialize)]
struct GlobalQuote {
    #[serde(rename = "05. price")]
    price: Option<String>,
    #[serde(rename = "06. volume")]
    volume: Option<String>,
    #[serde(rename = "08. previous close")]
    previous_close: Option<String>,
    #[serde(rename = "09. change")]
    change: Option<String>,
    #[serde(rename = "10. change percent")]
    change_percent: Option<String>,
    #[serde(rename = "03. high")]
    high: Option<String>,
    #[serde(rename = "04. low")]
    low: Option<String>,
}

pub async fn fetch_quote(client: &Client, api_key: &str, symbol: &str) -> AppResult<StockQuote> {
    let url = format!(
        "https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol={symbol}&apikey={api_key}"
    );
    let response = client
        .get(url)
        .send()
        .await
        .map_err(|error| AppError::Upstream(format!("Alpha Vantage request failed: {error}")))?;
    if !response.status().is_success() {
        return Err(AppError::Upstream(format!(
            "Alpha Vantage request returned {}",
            response.status()
        )));
    }
    let payload: GlobalQuoteResponse = response
        .json()
        .await
        .map_err(|error| AppError::Upstream(format!("Alpha Vantage response was invalid: {error}")))?;
    let quote = payload.quote.ok_or_else(|| {
        AppError::Upstream("Alpha Vantage returned an empty quote, possibly due to rate limits".into())
    })?;
    quote_from_av(symbol, quote)
}

fn quote_from_av(symbol: &str, quote: GlobalQuote) -> AppResult<StockQuote> {
    let ticker = universe::lookup(symbol);
    let price = parse_f64(quote.price.as_deref())
        .ok_or_else(|| AppError::Upstream("Alpha Vantage quote missing price".into()))?;
    let previous = parse_f64(quote.previous_close.as_deref());
    let change = parse_f64(quote.change.as_deref()).unwrap_or_else(|| previous.map(|prev| price - prev).unwrap_or(0.0));
    let change_percent = quote
        .change_percent
        .as_deref()
        .and_then(|value| parse_f64(Some(value.trim_end_matches('%'))))
        .unwrap_or(0.0);
    Ok(StockQuote {
        symbol: symbol.to_string(),
        name: ticker
            .map(|item| item.name.to_string())
            .unwrap_or_else(|| symbol.to_string()),
        sector: ticker
            .map(|item| item.sector.to_string())
            .unwrap_or_else(|| "Market".to_string()),
        price,
        change,
        change_percent,
        volume: quote
            .volume
            .as_deref()
            .and_then(|value| value.parse().ok())
            .unwrap_or(0),
        day_high: parse_f64(quote.high.as_deref()),
        day_low: parse_f64(quote.low.as_deref()),
        previous_close: previous,
        fifty_two_week_high: None,
        fifty_two_week_low: None,
        market_cap: None,
        currency: "USD".to_string(),
        exchange: None,
        sparkline: Vec::new(),
    })
}

fn parse_f64(value: Option<&str>) -> Option<f64> {
    value.and_then(|raw| raw.parse::<f64>().ok()).filter(|value| value.is_finite())
}
