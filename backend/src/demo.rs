use chrono::{Duration, Utc};

use crate::models::{
    leaders_from, ChartPoint, ChartResponse, NewsItem, NewsResponse, SearchHit, SearchResponse,
    StockQuote, StocksResponse,
};
use crate::universe::{self, Ticker};

struct DemoSeed {
    symbol: &'static str,
    price: f64,
    change_percent: f64,
    volume: u64,
    market_cap: u64,
}

const SEEDS: &[DemoSeed] = &[
    DemoSeed { symbol: "NVDA", price: 141.83, change_percent: 2.41, volume: 186_400_000, market_cap: 3_480_000_000_000 },
    DemoSeed { symbol: "AMD", price: 138.22, change_percent: 1.86, volume: 62_100_000, market_cap: 224_000_000_000 },
    DemoSeed { symbol: "AVGO", price: 342.10, change_percent: 1.12, volume: 28_400_000, market_cap: 1_610_000_000_000 },
    DemoSeed { symbol: "TSM", price: 198.44, change_percent: 0.94, volume: 14_200_000, market_cap: 1_030_000_000_000 },
    DemoSeed { symbol: "ASML", price: 812.55, change_percent: -0.42, volume: 1_850_000, market_cap: 320_000_000_000 },
    DemoSeed { symbol: "ARM", price: 146.30, change_percent: 3.18, volume: 9_700_000, market_cap: 155_000_000_000 },
    DemoSeed { symbol: "MU", price: 118.76, change_percent: 2.05, volume: 24_600_000, market_cap: 132_000_000_000 },
    DemoSeed { symbol: "AMAT", price: 184.20, change_percent: 0.61, volume: 7_300_000, market_cap: 152_000_000_000 },
    DemoSeed { symbol: "INTC", price: 22.48, change_percent: -1.74, volume: 71_200_000, market_cap: 97_000_000_000 },
    DemoSeed { symbol: "QCOM", price: 168.90, change_percent: 0.38, volume: 8_900_000, market_cap: 187_000_000_000 },
    DemoSeed { symbol: "SMCI", price: 42.15, change_percent: 4.62, volume: 48_500_000, market_cap: 25_000_000_000 },
    DemoSeed { symbol: "AAPL", price: 248.16, change_percent: 0.55, volume: 51_300_000, market_cap: 3_740_000_000_000 },
    DemoSeed { symbol: "MSFT", price: 438.72, change_percent: 0.81, volume: 22_800_000, market_cap: 3_260_000_000_000 },
    DemoSeed { symbol: "GOOGL", price: 176.40, change_percent: -0.27, volume: 27_100_000, market_cap: 2_160_000_000_000 },
    DemoSeed { symbol: "AMZN", price: 221.08, change_percent: 1.04, volume: 39_600_000, market_cap: 2_340_000_000_000 },
    DemoSeed { symbol: "META", price: 582.33, change_percent: 1.47, volume: 16_400_000, market_cap: 1_470_000_000_000 },
    DemoSeed { symbol: "TSLA", price: 412.55, change_percent: -2.16, volume: 98_700_000, market_cap: 1_320_000_000_000 },
    DemoSeed { symbol: "ORCL", price: 168.25, change_percent: 0.72, volume: 11_200_000, market_cap: 470_000_000_000 },
    DemoSeed { symbol: "CRM", price: 334.90, change_percent: -0.63, volume: 6_100_000, market_cap: 321_000_000_000 },
    DemoSeed { symbol: "ADBE", price: 512.40, change_percent: 0.19, volume: 3_400_000, market_cap: 226_000_000_000 },
    DemoSeed { symbol: "NFLX", price: 892.10, change_percent: 1.28, volume: 4_200_000, market_cap: 381_000_000_000 },
    DemoSeed { symbol: "PLTR", price: 78.64, change_percent: 3.55, volume: 84_200_000, market_cap: 179_000_000_000 },
    DemoSeed { symbol: "SNOW", price: 168.05, change_percent: -1.08, volume: 5_600_000, market_cap: 56_000_000_000 },
    DemoSeed { symbol: "NOW", price: 186.72, change_percent: 0.44, volume: 2_100_000, market_cap: 193_000_000_000 },
    DemoSeed { symbol: "IBM", price: 228.40, change_percent: -0.31, volume: 4_800_000, market_cap: 212_000_000_000 },
];

pub fn stocks(reason: Option<String>) -> StocksResponse {
    let stocks: Vec<StockQuote> = universe::UNIVERSE.iter().map(quote_for).collect();
    StocksResponse {
        source: "demo".to_string(),
        as_of: Utc::now().to_rfc3339(),
        universe: "AI & tech leaders".to_string(),
        fallback_reason: reason,
        leaders: leaders_from(&stocks),
        stocks,
    }
}

pub fn quote(symbol: &str) -> StockQuote {
    if let Some(ticker) = universe::lookup(symbol) {
        quote_for(ticker)
    } else {
        synthetic_quote(symbol)
    }
}

pub fn search(query: &str, reason: Option<String>) -> SearchResponse {
    let needle = query.trim().to_ascii_lowercase();
    let mut results: Vec<SearchHit> = universe::UNIVERSE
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
            exchange: Some("DEMO".to_string()),
            sector: Some(ticker.sector.to_string()),
            quote_type: Some("EQUITY".to_string()),
        })
        .collect();

    if results.is_empty() {
        if let Some(symbol) = universe::normalize_symbol(query) {
            results.insert(
                0,
                SearchHit {
                    symbol: symbol.clone(),
                    name: universe::lookup(&symbol)
                        .map(|ticker| ticker.name.to_string())
                        .unwrap_or_else(|| format!("{symbol} (demo)")),
                    exchange: Some("DEMO".to_string()),
                    sector: Some(
                        universe::lookup(&symbol)
                            .map(|ticker| ticker.sector.to_string())
                            .unwrap_or_else(|| "Market".to_string()),
                    ),
                    quote_type: Some("EQUITY".to_string()),
                },
            );
            results.truncate(8);
        }
    }

    SearchResponse {
        source: "demo".to_string(),
        query: query.to_string(),
        fallback_reason: reason,
        results,
    }
}

pub fn chart(symbol: &str, range: &str, reason: Option<String>) -> ChartResponse {
    let quote = quote(symbol);
    let name = quote.name.clone();
    let display_symbol = quote.symbol.clone();
    let (points_n, step_minutes) = match range {
        "1d" => (78, 5),
        "5d" => (65, 30),
        "1mo" => (22, 24 * 60),
        "3mo" => (66, 24 * 60),
        _ => (52, 7 * 24 * 60),
    };
    let now = Utc::now();
    let mut points = Vec::with_capacity(points_n);
    let start = quote.previous_close.unwrap_or(quote.price);
    for i in 0..points_n {
        let t = now - Duration::minutes(step_minutes * (points_n - 1 - i) as i64);
        let wave = ((i as f64) / 7.0).sin() * quote.price * 0.008;
        let drift = (quote.price - start) * (i as f64 / (points_n - 1) as f64);
        let close = (start + drift + wave).max(1.0);
        let open = close - wave * 0.3;
        points.push(ChartPoint {
            time: t.timestamp(),
            open: Some(open),
            high: Some(close.max(open) + quote.price * 0.003),
            low: Some(close.min(open) - quote.price * 0.003),
            close,
            volume: Some(quote.volume / points_n as u64),
        });
    }
    ChartResponse {
        source: "demo".to_string(),
        symbol: display_symbol,
        name,
        range: range.to_string(),
        interval: if range == "1d" { "5m" } else if range == "5d" { "30m" } else { "1d" }.to_string(),
        currency: "USD".to_string(),
        fallback_reason: reason,
        points,
    }
}

pub fn news(symbol: Option<&str>, reason: Option<String>) -> NewsResponse {
    let now = Utc::now();
    let symbols: Vec<&str> = match symbol {
        Some(value) => vec![value],
        None => vec!["NVDA", "MSFT", "AAPL", "AVGO", "PLTR", "AMD"],
    };
    let headlines = [
        ("AI infrastructure spending stays in focus as chip demand holds", "modern trades"),
        ("Cloud providers outline next-generation accelerator roadmaps", "Market Desk"),
        ("Analysts weigh valuation after the latest earnings cycle", "Equity Notes"),
        ("Supply-chain checks point to steady data-center orders", "Silicon Report"),
    ];
    let mut items = Vec::new();
    for (index, related) in symbols.iter().enumerate() {
        for (offset, (title, publisher)) in headlines.iter().enumerate() {
            let published = now - Duration::hours((index * 3 + offset) as i64);
            items.push(NewsItem {
                id: format!("demo-{related}-{offset}"),
                title: format!("{related}: {title}"),
                summary: Some("Sample headline used when live news feeds are unavailable.".to_string()),
                publisher: publisher.to_string(),
                url: format!("https://finance.yahoo.com/quote/{related}"),
                published_at: Some(published.to_rfc3339()),
                related_symbols: vec![related.to_string()],
                thumbnail: None,
            });
        }
    }
    NewsResponse {
        source: "demo".to_string(),
        symbol: symbol.map(str::to_string),
        fallback_reason: reason,
        items,
    }
}

fn synthetic_quote(symbol: &str) -> StockQuote {
    let mut hash: u64 = 0;
    for byte in symbol.bytes() {
        hash = hash.wrapping_mul(33).wrapping_add(u64::from(byte));
    }
    let price = 18.0 + (hash % 420) as f64 + ((hash / 11) % 90) as f64 / 100.0;
    let change_percent = ((hash % 700) as f64 / 100.0) - 3.5;
    let previous = price / (1.0 + change_percent / 100.0);
    let volume = 1_200_000 + (hash % 40_000_000);
    StockQuote {
        symbol: symbol.to_string(),
        name: format!("{symbol} (demo)"),
        sector: "Market".to_string(),
        price,
        change: price - previous,
        change_percent,
        volume,
        day_high: Some(price * 1.012),
        day_low: Some(price * 0.986),
        previous_close: Some(previous),
        fifty_two_week_high: Some(price * 1.28),
        fifty_two_week_low: Some(price * 0.72),
        market_cap: Some(8_000_000_000 + (hash % 90_000_000_000)),
        currency: "USD".to_string(),
        exchange: Some("DEMO".to_string()),
        sparkline: sparkline(price, previous),
    }
}

fn quote_for(ticker: &Ticker) -> StockQuote {
    let seed = SEEDS
        .iter()
        .find(|seed| seed.symbol == ticker.symbol)
        .unwrap_or(&SEEDS[0]);
    let previous = seed.price / (1.0 + seed.change_percent / 100.0);
    let change = seed.price - previous;
    StockQuote {
        symbol: ticker.symbol.to_string(),
        name: ticker.name.to_string(),
        sector: ticker.sector.to_string(),
        price: seed.price,
        change,
        change_percent: seed.change_percent,
        volume: seed.volume,
        day_high: Some(seed.price * 1.012),
        day_low: Some(seed.price * 0.986),
        previous_close: Some(previous),
        fifty_two_week_high: Some(seed.price * 1.28),
        fifty_two_week_low: Some(seed.price * 0.72),
        market_cap: Some(seed.market_cap),
        currency: "USD".to_string(),
        exchange: Some("DEMO".to_string()),
        sparkline: sparkline(seed.price, previous),
    }
}

fn sparkline(price: f64, previous: f64) -> Vec<f64> {
    (0..24)
        .map(|i| {
            let t = i as f64 / 23.0;
            let wave = (t * std::f64::consts::PI * 2.0).sin() * price * 0.006;
            previous + (price - previous) * t + wave
        })
        .collect()
}
