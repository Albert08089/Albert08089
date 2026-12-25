"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { fetchChart, fetchMarketNews, fetchStocks } from "@/lib/api";
import type {
  ChartPoint,
  ChartRange,
  NewsItem,
  SortMode,
  StockQuote,
  StocksResponse,
} from "@/lib/types";

export function useMarketHome() {
  const [stocks, setStocks] = useState<StocksResponse | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [selected, setSelected] = useState("NVDA");
  const [range, setRange] = useState<ChartRange>("1d");
  const [sort, setSort] = useState<SortMode>("movers");
  const [query, setQuery] = useState("");
  const [chartPoints, setChartPoints] = useState<ChartPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [newsLoading, setNewsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chartError, setChartError] = useState<string | null>(null);
  const [newsError, setNewsError] = useState<string | null>(null);
  const selectedRef = useRef(selected);
  const stocksRef = useRef(stocks);
  const newsRef = useRef(news);
  const chartPointsRef = useRef(chartPoints);
  selectedRef.current = selected;
  stocksRef.current = stocks;
  newsRef.current = news;
  chartPointsRef.current = chartPoints;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const firstStocks = stocksRef.current == null;
      const firstNews = newsRef.current.length === 0;
      if (firstStocks) setLoading(true);
      if (firstNews) setNewsLoading(true);
      setError(null);
      setNewsError(null);

      const stocksTask = fetchStocks()
        .then((payload) => {
          if (cancelled) return;
          setStocks(payload);
          const current = selectedRef.current;
          if (!payload.stocks.some((stock) => stock.symbol === current) && payload.stocks[0]) {
            setSelected(payload.stocks[0].symbol);
          }
        })
        .catch((err: unknown) => {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : "Unable to load stocks");
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });

      const newsTask = fetchMarketNews()
        .then((payload) => {
          if (!cancelled) setNews(payload.items);
        })
        .catch((err: unknown) => {
          if (!cancelled) {
            setNewsError(err instanceof Error ? err.message : "Unable to load news");
          }
        })
        .finally(() => {
          if (!cancelled) setNewsLoading(false);
        });

      await Promise.all([stocksTask, newsTask]);
    }

    load();
    const timer = window.setInterval(load, 45_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadChart() {
      if (chartPointsRef.current.length === 0) setChartLoading(true);
      setChartError(null);
      try {
        const payload = await fetchChart(selected, range);
        if (!cancelled) setChartPoints(payload.points);
      } catch (err) {
        if (!cancelled) {
          setChartPoints([]);
          setChartError(err instanceof Error ? err.message : "Unable to load chart");
        }
      } finally {
        if (!cancelled) setChartLoading(false);
      }
    }
    loadChart();
    return () => {
      cancelled = true;
    };
  }, [selected, range]);

  const selectedStock = stocks?.stocks.find((stock) => stock.symbol === selected) ?? null;

  const visibleStocks = useMemo(() => {
    const rows = [...(stocks?.stocks ?? [])];
    const filtered = query.trim()
      ? rows.filter((stock) => {
          const needle = query.trim().toLowerCase();
          return (
            stock.symbol.toLowerCase().includes(needle) ||
            stock.name.toLowerCase().includes(needle) ||
            stock.sector.toLowerCase().includes(needle)
          );
        })
      : rows;

    switch (sort) {
      case "gainers":
        return filtered.sort((a, b) => b.changePercent - a.changePercent);
      case "losers":
        return filtered.sort((a, b) => a.changePercent - b.changePercent);
      case "active":
        return filtered.sort((a, b) => b.volume - a.volume);
      case "name":
        return filtered.sort((a, b) => a.symbol.localeCompare(b.symbol));
      default:
        return filtered.sort(
          (a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent),
        );
    }
  }, [stocks, query, sort]);

  return {
    stocks,
    news,
    selected,
    setSelected,
    range,
    setRange,
    sort,
    setSort,
    query,
    setQuery,
    chartPoints,
    loading,
    chartLoading,
    newsLoading,
    error,
    chartError,
    newsError,
    selectedStock,
    visibleStocks,
  };
}

export type MarketHomeState = ReturnType<typeof useMarketHome>;
export type { StockQuote };
