use chrono::{DateTime, Utc};
use quick_xml::de::from_str;
use reqwest::Client;
use serde::Deserialize;

use crate::error::{AppError, AppResult};
use crate::models::NewsItem;

const USER_AGENT: &str = "Mozilla/5.0 (compatible; HelioStockTracker/0.1; +https://localhost)";

#[derive(Debug, Deserialize)]
struct YahooSearch {
    news: Option<Vec<YahooNews>>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct YahooNews {
    uuid: Option<String>,
    title: Option<String>,
    publisher: Option<String>,
    link: Option<String>,
    provider_publish_time: Option<i64>,
    related_tickers: Option<Vec<String>>,
    thumbnail: Option<YahooThumb>,
}

#[derive(Debug, Deserialize)]
struct YahooThumb {
    resolutions: Option<Vec<YahooThumbRes>>,
}

#[derive(Debug, Deserialize)]
struct YahooThumbRes {
    url: Option<String>,
}

#[derive(Debug, Deserialize)]
struct RssFeed {
    channel: Option<RssChannel>,
}

#[derive(Debug, Deserialize)]
struct RssChannel {
    item: Option<Vec<RssItem>>,
}

#[derive(Debug, Deserialize)]
struct RssItem {
    title: Option<String>,
    link: Option<String>,
    description: Option<String>,
    #[serde(rename = "pubDate")]
    pub_date: Option<String>,
    guid: Option<String>,
}

pub async fn yahoo_search(client: &Client, query: &str, count: u8) -> AppResult<Vec<NewsItem>> {
    let url = format!(
        "https://query1.finance.yahoo.com/v1/finance/search?q={}&quotesCount=0&newsCount={count}",
        urlencoding::encode(query)
    );
    let response = client
        .get(url)
        .header("User-Agent", USER_AGENT)
        .send()
        .await
        .map_err(|error| AppError::Upstream(format!("Yahoo news search failed: {error}")))?;
    if !response.status().is_success() {
        return Err(AppError::Upstream(format!(
            "Yahoo news search returned {}",
            response.status()
        )));
    }
    let payload: YahooSearch = response
        .json()
        .await
        .map_err(|error| AppError::Upstream(format!("Yahoo news search was invalid: {error}")))?;
    Ok(payload
        .news
        .unwrap_or_default()
        .into_iter()
        .filter_map(from_yahoo_news)
        .collect())
}

pub async fn yahoo_rss(client: &Client, symbol: &str) -> AppResult<Vec<NewsItem>> {
    let url = format!(
        "https://feeds.finance.yahoo.com/rss/2.0/headline?s={symbol}&region=US&lang=en-US"
    );
    rss_items(client, &url, Some(symbol), "Yahoo Finance").await
}

pub async fn google_rss(client: &Client, query: &str, symbol: Option<&str>) -> AppResult<Vec<NewsItem>> {
    let url = format!(
        "https://news.google.com/rss/search?q={}&hl=en-US&gl=US&ceid=US:en",
        urlencoding::encode(query)
    );
    rss_items(client, &url, symbol, "Google News").await
}

async fn rss_items(
    client: &Client,
    url: &str,
    symbol: Option<&str>,
    publisher_fallback: &str,
) -> AppResult<Vec<NewsItem>> {
    let response = client
        .get(url)
        .header("User-Agent", USER_AGENT)
        .send()
        .await
        .map_err(|error| AppError::Upstream(format!("RSS request failed: {error}")))?;
    if !response.status().is_success() {
        return Err(AppError::Upstream(format!(
            "RSS request returned {}",
            response.status()
        )));
    }
    let body = response
        .text()
        .await
        .map_err(|error| AppError::Upstream(format!("RSS body was unreadable: {error}")))?;
    let feed: RssFeed = from_str(&body)
        .map_err(|error| AppError::Upstream(format!("RSS XML was invalid: {error}")))?;
    Ok(feed
        .channel
        .and_then(|channel| channel.item)
        .unwrap_or_default()
        .into_iter()
        .filter_map(|item| from_rss(item, symbol, publisher_fallback))
        .collect())
}

fn from_yahoo_news(item: YahooNews) -> Option<NewsItem> {
    let title = item.title.filter(|value| !value.trim().is_empty())?;
    let url = item.link.filter(|value| is_http_url(value))?;
    let published_at = item.provider_publish_time.and_then(|ts| {
        DateTime::from_timestamp(ts, 0).map(|value| value.to_rfc3339())
    });
    let thumbnail = item
        .thumbnail
        .and_then(|thumb| thumb.resolutions)
        .and_then(|resolutions| {
            resolutions
                .into_iter()
                .filter_map(|res| res.url)
                .find(|url| is_http_url(url))
        });
    Some(NewsItem {
        id: item.uuid.unwrap_or_else(|| url.clone()),
        title,
        summary: None,
        publisher: item.publisher.unwrap_or_else(|| "Yahoo Finance".to_string()),
        url,
        published_at,
        related_symbols: item.related_tickers.unwrap_or_default(),
        thumbnail,
    })
}

fn from_rss(item: RssItem, symbol: Option<&str>, publisher_fallback: &str) -> Option<NewsItem> {
    let title = item.title.filter(|value| !value.trim().is_empty())?;
    let url = item.link.filter(|value| is_http_url(value))?;
    let published_at = item.pub_date.as_deref().and_then(parse_rss_date);
    Some(NewsItem {
        id: item.guid.unwrap_or_else(|| url.clone()),
        title,
        summary: item
            .description
            .as_deref()
            .map(strip_html)
            .filter(|value| !value.is_empty()),
        publisher: publisher_fallback.to_string(),
        url,
        published_at,
        related_symbols: symbol.map(|value| vec![value.to_string()]).unwrap_or_default(),
        thumbnail: None,
    })
}

fn parse_rss_date(value: &str) -> Option<String> {
    DateTime::parse_from_rfc2822(value)
        .ok()
        .map(|date| date.with_timezone(&Utc).to_rfc3339())
        .or_else(|| {
            DateTime::parse_from_rfc3339(value)
                .ok()
                .map(|date| date.to_rfc3339())
        })
}

fn strip_html(value: &str) -> String {
    let mut output = String::new();
    let mut in_tag = false;
    for ch in value.chars() {
        match ch {
            '<' => in_tag = true,
            '>' => in_tag = false,
            _ if !in_tag => output.push(ch),
            _ => {}
        }
    }
    output
        .replace("&amp;", "&")
        .replace("&quot;", "\"")
        .replace("&#39;", "'")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

fn is_http_url(value: &str) -> bool {
    value.starts_with("https://") || value.starts_with("http://")
}

pub fn merge_news(mut items: Vec<NewsItem>, limit: usize) -> Vec<NewsItem> {
    items.sort_by(|a, b| b.published_at.cmp(&a.published_at));
    let mut seen = std::collections::HashSet::new();
    items.retain(|item| {
        let key = item.title.to_ascii_lowercase();
        seen.insert(key)
    });
    items.truncate(limit);
    items
}
