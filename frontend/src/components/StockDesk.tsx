"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Brand } from "@/components/Brand";
import { NewsFeed } from "@/components/NewsFeed";
import { StockSearch } from "@/components/StockSearch";
import { StatusBanner } from "@/components/StatusBanner";
import { StockChart } from "@/components/StockChart";
import { fetchChart, fetchStock, fetchSymbolNews } from "@/lib/api";
import {
  changeTone,
  formatChange,
  formatMarketCap,
  formatPercent,
  formatPrice,
  formatVolume,
} from "@/lib/format";
import type { ChartPoint, ChartRange, NewsItem, StockQuote } from "@/lib/types";

export function StockDesk({ symbol }: { symbol: string }) {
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

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setNewsLoading(true);
      setError(null);
      setNewsError(null);
      try {
        const quote = await fetchStock(symbol);
        if (!cancelled) setStock(quote);
      } catch (err) {
        if (!cancelled) {
          setStock(null);
          setError(err instanceof Error ? err.message : "Unable to load this ticker");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }

      try {
        const payload = await fetchSymbolNews(symbol);
        if (!cancelled) {
          setNews(payload.items);
          setSource(payload.source);
          setFallbackReason(payload.fallbackReason);
        }
      } catch (err) {
        if (!cancelled) {
          setNewsError(err instanceof Error ? err.message : "Unable to load news");
        }
      } finally {
        if (!cancelled) setNewsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  useEffect(() => {
    let cancelled = false;
    async function loadChart() {
      setChartLoading(true);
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

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-center gap-4">
            <Brand compact />
            <h1 className="text-2xl font-semibold">{symbol} desk</h1>
          </div>
          <div className="flex w-full items-center gap-4 sm:w-auto">
            <StockSearch className="sm:w-72" />
            <Link href="/" className="shrink-0 text-sm text-slate-400 hover:text-white">
              Back to market
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-6">
        {error ? (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-5">
            <p className="font-medium text-rose-100">Ticker unavailable</p>
            <p className="mt-1 text-sm text-rose-100/80">{error}</p>
          </div>
        ) : null}

        {source ? <StatusBanner source={source} fallbackReason={fallbackReason} /> : null}

        {loading ? (
          <div className="h-28 animate-pulse rounded-3xl bg-white/5" />
        ) : stock ? (
          <section className="rounded-3xl border border-white/10 bg-[#101624] p-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-slate-400">{stock.sector}</p>
                <h2 className="text-3xl font-semibold">
                  {stock.name} <span className="text-slate-500">{stock.symbol}</span>
                </h2>
                <div className="mt-3 flex flex-wrap items-baseline gap-3">
                  <span className="text-3xl">{formatPrice(stock.price, stock.currency)}</span>
                  <span className={changeTone(stock.changePercent)}>
                    {formatChange(stock.change)} ({formatPercent(stock.changePercent)})
                  </span>
                </div>
              </div>
              <p className="text-sm text-slate-400">{stock.exchange ?? "US listing"}</p>
            </div>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Day range" value={`${formatPrice(stock.dayLow)} – ${formatPrice(stock.dayHigh)}`} />
              <Stat label="Previous close" value={formatPrice(stock.previousClose)} />
              <Stat label="Volume" value={formatVolume(stock.volume)} />
              <Stat
                label="52-week range"
                value={`${formatPrice(stock.fiftyTwoWeekLow)} – ${formatPrice(stock.fiftyTwoWeekHigh)}`}
              />
              {stock.marketCap ? (
                <Stat label="Market cap" value={formatMarketCap(stock.marketCap)} />
              ) : null}
            </dl>
          </section>
        ) : null}

        <StockChart
          points={points}
          range={range}
          onRangeChange={setRange}
          positive={(stock?.changePercent ?? 0) >= 0}
          loading={chartLoading}
          error={chartError}
        />

        <section className="rounded-3xl border border-white/10 bg-[#101624] p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">News</p>
          <h2 className="mb-4 text-lg font-semibold">Stories about {symbol}</h2>
          <NewsFeed
            items={news}
            loading={newsLoading}
            error={newsError}
            emptyMessage={`No recent headlines were found for ${symbol}.`}
          />
        </section>
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-black/20 p-4">
      <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-white">{value}</dd>
    </div>
  );
}
