use chrono::{Duration, Utc};
use reqwest::Client;
use serde::Deserialize;

use crate::error::{AppError, AppResult};
use crate::models::NewsItem;

#[derive(Debug, Deserialize)]
struct FinnhubArticle {
    category: Option<String>,
    datetime: Option<i64>,
    headline: Option<String>,
    id: Option<i64>,
    related: Option<String>,
    source: Option<String>,
    summary: Option<String>,
    url: Option<String>,
    image: Option<String>,
}

pub async fn company_news(client: &Client, api_key: &str, symbol: &str) -> AppResult<Vec<NewsItem>> {
    let to = Utc::now().date_naive();
    let from = to - Duration::days(7);
    let url = format!(
        "https://finnhub.io/api/v1/company-news?symbol={symbol}&from={from}&to={to}&token={api_key}"
    );
    let response = client
        .get(url)
        .send()
        .await
        .map_err(|error| AppError::Upstream(format!("Finnhub request failed: {error}")))?;
    if !response.status().is_success() {
        return Err(AppError::Upstream(format!(
            "Finnhub request returned {}",
            response.status()
        )));
    }
    let articles: Vec<FinnhubArticle> = response
        .json()
        .await
        .map_err(|error| AppError::Upstream(format!("Finnhub response was invalid: {error}")))?;

    Ok(articles
        .into_iter()
        .filter_map(|article| {
            let title = article.headline.filter(|value| !value.trim().is_empty())?;
            let url = article.url.filter(|value| is_http_url(value))?;
            let published_at = article.datetime.and_then(|ts| {
                chrono::DateTime::from_timestamp(ts, 0).map(|value| value.to_rfc3339())
            });
            Some(NewsItem {
                id: format!("finnhub-{}", article.id.unwrap_or(0)),
                title,
                summary: article.summary.filter(|value| !value.trim().is_empty()),
                publisher: article
                    .source
                    .or(article.category)
                    .unwrap_or_else(|| "Finnhub".to_string()),
                url,
                published_at,
                related_symbols: article
                    .related
                    .map(|value| {
                        value
                            .split(',')
                            .map(|item| item.trim().to_uppercase())
                            .filter(|item| !item.is_empty())
                            .collect()
                    })
                    .unwrap_or_else(|| vec![symbol.to_string()]),
                thumbnail: article.image.filter(|value| is_http_url(value)),
            })
        })
        .collect())
}

fn is_http_url(value: &str) -> bool {
    value.starts_with("https://") || value.starts_with("http://")
}
