"use client";

import { useEffect, useRef, useState } from "react";

import { fetchChart, fetchStock, fetchSymbolNews } from "@/lib/api";
import type { ChartPoint, ChartRange, NewsItem, StockQuote } from "@/lib/types";

export function useIpadDesk(symbol: string) {
  const [stock, setStock] = useState<StockQuote | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [points, setPoints] = useState<ChartPoint[]>([]);
  const [range, setRange] = useState<ChartRange>("1d");
  const [source, setSource] = useState<string | null>(null);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [newsLoading, setNewsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chartError, setChartError] = useState<string | null>(null);
  const [newsError, setNewsError] = useState<string | null>(null);
  const stockRef = useRef(stock);
  const newsRef = useRef(news);
  const pointsRef = useRef(points);
  stockRef.current = stock;
  newsRef.current = news;
  pointsRef.current = points;

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (stockRef.current == null) setLoading(true);
      if (newsRef.current.length === 0) setNewsLoading(true);
      setError(null);
      setNewsError(null);

      const quoteTask = fetchStock(symbol)
        .then((quote) => {
          if (!cancelled) setStock(quote);
        })
        .catch((err: unknown) => {
          if (!cancelled) {
            setStock(null);
            setError(err instanceof Error ? err.message : "Unable to load this ticker");
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });

      const newsTask = fetchSymbolNews(symbol)
        .then((payload) => {
          if (!cancelled) {
            setNews(payload.items);
            setSource(payload.source);
            setFallbackReason(payload.fallbackReason);
          }
        })
        .catch((err: unknown) => {
          if (!cancelled) {
            setNewsError(err instanceof Error ? err.message : "Unable to load news");
          }
        })
        .finally(() => {
          if (!cancelled) setNewsLoading(false);
        });

      await Promise.all([quoteTask, newsTask]);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  useEffect(() => {
    let cancelled = false;
    async function loadChart() {
      if (pointsRef.current.length === 0) setChartLoading(true);
      setChartError(null);
      try {
        const payload = await fetchChart(symbol, range);
        if (!cancelled) {
          setPoints(payload.points);
          setSource(payload.source);
          setFallbackReason(payload.fallbackReason);
        }
      } catch (err) {
        if (!cancelled) {
          setPoints([]);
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
  }, [symbol, range]);

  return {
    stock,
    news,
    points,
    range,
    setRange,
    source,
    fallbackReason,
    loading,
    chartLoading,
    newsLoading,
    error,
    chartError,
    newsError,
  };
}

export type IpadDeskState = ReturnType<typeof useIpadDesk>;
