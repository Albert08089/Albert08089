use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StockQuote {
    pub symbol: String,
    pub name: String,
    pub sector: String,
    pub price: f64,
    pub change: f64,
    pub change_percent: f64,
    pub volume: u64,
    pub day_high: Option<f64>,
    pub day_low: Option<f64>,
    pub previous_close: Option<f64>,
    pub fifty_two_week_high: Option<f64>,
    pub fifty_two_week_low: Option<f64>,
    pub market_cap: Option<u64>,
    pub currency: String,
    pub exchange: Option<String>,
    pub sparkline: Vec<f64>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketLeaders {
    pub gainer: Option<StockQuote>,
    pub loser: Option<StockQuote>,
    pub most_active: Option<StockQuote>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StocksResponse {
    pub source: String,
    pub as_of: String,
    pub universe: String,
    pub fallback_reason: Option<String>,
    pub stocks: Vec<StockQuote>,
    pub leaders: MarketLeaders,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChartPoint {
    pub time: i64,
    pub open: Option<f64>,
    pub high: Option<f64>,
    pub low: Option<f64>,
    pub close: f64,
    pub volume: Option<u64>,
}

/// Fill gaps when a source omits open, high, or low.
/// A missing open uses the previous close, or this bar's close on the first bar.
/// A missing high or low uses the open and close. High and low are then widened
/// so they still contain the body.
pub fn fill_missing_ohlc(points: &mut [ChartPoint]) {
    let mut previous_close = None;
    for point in points.iter_mut() {
        if !point.close.is_finite() {
            continue;
        }
        let open = point
            .open
            .filter(|value| value.is_finite())
            .or(previous_close)
            .unwrap_or(point.close);
        let high = point
            .high
            .filter(|value| value.is_finite())
            .unwrap_or_else(|| open.max(point.close));
        let low = point
            .low
            .filter(|value| value.is_finite())
            .unwrap_or_else(|| open.min(point.close));
        point.open = Some(open);
        point.high = Some(high.max(open).max(point.close));
        point.low = Some(low.min(open).min(point.close));
        previous_close = Some(point.close);
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChartResponse {
    pub source: String,
    pub symbol: String,
    pub name: String,
    pub range: String,
    pub interval: String,
    pub currency: String,
    pub fallback_reason: Option<String>,
    pub points: Vec<ChartPoint>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewsItem {
    pub id: String,
    pub title: String,
    pub summary: Option<String>,
    pub publisher: String,
    pub url: String,
    pub published_at: Option<String>,
    pub related_symbols: Vec<String>,
    pub thumbnail: Option<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewsResponse {
    pub source: String,
    pub symbol: Option<String>,
    pub fallback_reason: Option<String>,
    pub items: Vec<NewsItem>,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HealthResponse {
    pub status: String,
    pub mode: String,
    pub finnhub_configured: bool,
    pub alphavantage_configured: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchHit {
    pub symbol: String,
    pub name: String,
    pub exchange: Option<String>,
    pub sector: Option<String>,
    pub quote_type: Option<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchResponse {
    pub source: String,
    pub query: String,
    pub fallback_reason: Option<String>,
    pub results: Vec<SearchHit>,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StatusResponse {
    pub source: String,
    pub mode: String,
    pub as_of: String,
    pub tracked_symbols: usize,
    pub fallback_reason: Option<String>,
}

pub fn leaders_from(stocks: &[StockQuote]) -> MarketLeaders {
    let gainer = stocks
        .iter()
        .max_by(|a, b| a.change_percent.total_cmp(&b.change_percent))
        .cloned();
    let loser = stocks
        .iter()
        .min_by(|a, b| a.change_percent.total_cmp(&b.change_percent))
        .cloned();
    let most_active = stocks.iter().max_by_key(|stock| stock.volume).cloned();
    MarketLeaders {
        gainer,
        loser,
        most_active,
    }
}

#[cfg(test)]
mod tests {
    use super::{fill_missing_ohlc, ChartPoint};

    #[test]
    fn fills_missing_ohlc_from_close() {
        let mut points = vec![
            ChartPoint {
                time: 1,
                open: None,
                high: None,
                low: None,
                close: 10.0,
                volume: None,
            },
            ChartPoint {
                time: 2,
                open: None,
                high: Some(12.0),
                low: None,
                close: 11.0,
                volume: None,
            },
        ];
        fill_missing_ohlc(&mut points);
        assert_eq!(points[0].open, Some(10.0));
        assert_eq!(points[0].high, Some(10.0));
        assert_eq!(points[0].low, Some(10.0));
        assert_eq!(points[1].open, Some(10.0));
        assert_eq!(points[1].high, Some(12.0));
        assert_eq!(points[1].low, Some(10.0));
    }
}
