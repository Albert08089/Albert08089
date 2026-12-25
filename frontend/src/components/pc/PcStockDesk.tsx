"use client";

import { useEffect, useState } from "react";

import { NewsFeed } from "@/components/NewsFeed";
import { PcChartPanel } from "@/components/pc/PcChartPanel";
import { PcHeader } from "@/components/pc/PcHeader";
import { PcStatus } from "@/components/pc/PcStatus";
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

export function PcStockDesk({ symbol }: { symbol: string }) {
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
    <div className="flex h-screen min-w-[1280px] flex-col overflow-hidden bg-[#070b14] text-slate-100">
      <PcHeader title={`${symbol} desk`} backHref="/" />

      <main className="flex min-h-0 flex-1 flex-col gap-3 px-6 py-3">
        {error ? (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4">
            <p className="font-medium text-rose-100">Ticker unavailable</p>
            <p className="mt-1 text-sm text-rose-100/80">{error}</p>
          </div>
        ) : null}

        {source ? <PcStatus source={source} fallbackReason={fallbackReason} /> : null}

        <section className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_360px] gap-4">
          <div className="flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto">
            {loading ? (
              <div className="h-28 animate-pulse rounded-2xl bg-white/5" />
            ) : stock ? (
              <section className="shrink-0 rounded-2xl border border-white/10 bg-[#101624] p-5">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-sm text-slate-400">{stock.sector}</p>
                    <h2 className="text-3xl font-semibold">
                      {stock.name} <span className="text-slate-500">{stock.symbol}</span>
                    </h2>
                    <div className="mt-3 flex items-baseline gap-3">
                      <span className="text-3xl">{formatPrice(stock.price, stock.currency)}</span>
                      <span className={changeTone(stock.changePercent)}>
                        {formatChange(stock.change)} ({formatPercent(stock.changePercent)})
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-slate-400">{stock.exchange ?? "US listing"}</p>
                </div>
                <dl className="mt-5 grid grid-cols-5 gap-3">
                  <Stat label="Day range" value={`${formatPrice(stock.dayLow)} – ${formatPrice(stock.dayHigh)}`} />
                  <Stat label="Previous close" value={formatPrice(stock.previousClose)} />
                  <Stat label="Volume" value={formatVolume(stock.volume)} />
                  <Stat
                    label="52-week range"
                    value={`${formatPrice(stock.fiftyTwoWeekLow)} – ${formatPrice(stock.fiftyTwoWeekHigh)}`}
                  />
                  <Stat label="Market cap" value={formatMarketCap(stock.marketCap)} />
                </dl>
              </section>
            ) : null}

            <PcChartPanel
              points={points}
              range={range}
              onRangeChange={setRange}
              loading={chartLoading}
              error={chartError}
            />
          </div>

          <aside className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#101624] p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">News</p>
            <h2 className="mb-3 shrink-0 text-lg font-semibold">Stories about {symbol}</h2>
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              <NewsFeed
                items={news}
                loading={newsLoading}
                error={newsError}
                emptyMessage={`No recent headlines were found for ${symbol}.`}
              />
            </div>
          </aside>
        </section>
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-black/20 p-3">
      <dt className="text-[11px] uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-white">{value}</dd>
    </div>
  );
}
