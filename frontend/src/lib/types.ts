export type DataSource = "live" | "demo";

export type StockQuote = {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  dayHigh: number | null;
  dayLow: number | null;
  previousClose: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  marketCap: number | null;
  currency: string;
  exchange: string | null;
  sparkline: number[];
};

export type MarketLeaders = {
  gainer: StockQuote | null;
  loser: StockQuote | null;
  mostActive: StockQuote | null;
};

export type StocksResponse = {
  source: DataSource | string;
  asOf: string;
  universe: string;
  fallbackReason: string | null;
  stocks: StockQuote[];
  leaders: MarketLeaders;
};

export type ChartPoint = {
  time: number;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number;
  volume: number | null;
};

export type ChartResponse = {
  source: string;
  symbol: string;
  name: string;
  range: string;
  interval: string;
  currency: string;
  fallbackReason: string | null;
  points: ChartPoint[];
};

export type NewsItem = {
  id: string;
  title: string;
  summary: string | null;
  publisher: string;
  url: string;
  publishedAt: string | null;
  relatedSymbols: string[];
  thumbnail: string | null;
};

export type NewsResponse = {
  source: string;
  symbol: string | null;
  fallbackReason: string | null;
  items: NewsItem[];
};

export type StatusResponse = {
  source: string;
  mode: string;
  asOf: string;
  trackedSymbols: number;
  fallbackReason: string | null;
};

export type SearchHit = {
  symbol: string;
  name: string;
  exchange: string | null;
  sector: string | null;
  quoteType: string | null;
};

export type SearchResponse = {
  source: string;
  query: string;
  fallbackReason: string | null;
  results: SearchHit[];
};

export type ChartRange = "1d" | "5d" | "1mo" | "3mo" | "1y";
export type SortMode = "movers" | "gainers" | "losers" | "active" | "name";
