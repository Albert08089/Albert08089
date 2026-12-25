"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { fetchChart, fetchMarketNews, fetchStocks } from "@/lib/api";
import type {
  ChartPoint,
  ChartRange,
  NewsItem,
  SortMode,
  StocksResponse,
} from "@/lib/types";

import { filterAndSortStocks } from "./market";

export function useIpadMarket() {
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
      if (stocksRef.current == null) setLoading(true);
      if (newsRef.current.length === 0) setNewsLoading(true);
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
  const visibleStocks = useMemo(
    () => filterAndSortStocks(stocks?.stocks ?? [], query, sort),
    [stocks, query, sort],
  );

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

export type IpadMarketState = ReturnType<typeof useIpadMarket>;
