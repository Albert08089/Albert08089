import type {
  ChartRange,
  ChartResponse,
  NewsResponse,
  SearchResponse,
  StatusResponse,
  StockQuote,
  StocksResponse,
} from "./types";

const DEFAULT_BACKEND = "http://127.0.0.1:8080";

export function apiBaseUrl() {
  if (typeof window === "undefined") {
    return process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || DEFAULT_BACKEND;
  }
  // Same-origin calls go through the Next.js rewrite to the Rust API.
  // Set NEXT_PUBLIC_API_URL only when the browser should call the backend directly.
  return process.env.NEXT_PUBLIC_API_URL || "";
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBaseUrl()}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // Keep the status-based message when the body is not JSON.
    }
    throw new ApiError(message, response.status);
  }

  return (await response.json()) as T;
}

export function fetchStocks() {
  return request<StocksResponse>("/api/stocks");
}

export function searchStocks(query: string) {
  return request<SearchResponse>(`/api/search?q=${encodeURIComponent(query)}`);
}

export function fetchStock(symbol: string) {
  return request<StockQuote>(`/api/stocks/${encodeURIComponent(symbol)}`);
}

export function fetchChart(symbol: string, range: ChartRange) {
  return request<ChartResponse>(
    `/api/stocks/${encodeURIComponent(symbol)}/chart?range=${range}`,
  );
}

export function fetchMarketNews() {
  return request<NewsResponse>("/api/news");
}

export function fetchSymbolNews(symbol: string) {
  return request<NewsResponse>(`/api/stocks/${encodeURIComponent(symbol)}/news`);
}

export function fetchStatus() {
  return request<StatusResponse>("/api/status");
}
