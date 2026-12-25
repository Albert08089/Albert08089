"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { NewsFeed } from "@/components/NewsFeed";
import { PcChartPanel } from "@/components/pc/PcChartPanel";
import { PcHeader } from "@/components/pc/PcHeader";
import { PcSessionStrip } from "@/components/pc/PcSessionStrip";
import { PcStatus } from "@/components/pc/PcStatus";
import { PcTickerTape } from "@/components/pc/PcTickerTape";
import { PcWatchlist } from "@/components/pc/PcWatchlist";
import { fetchChart, fetchMarketNews, fetchStocks } from "@/lib/api";
import { changeTone, formatChange, formatPercent, formatPrice } from "@/lib/format";
import type { ChartPoint, ChartRange, NewsItem, SortMode, StockQuote, StocksResponse } from "@/lib/types";

export function PcDashboard() {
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

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setNewsLoading(true);
      setError(null);
      setNewsError(null);
      try {
        const payload = await fetchStocks();
        if (cancelled) return;
        setStocks(payload);
        if (!payload.stocks.some((stock) => stock.symbol === selected) && payload.stocks[0]) {
          setSelected(payload.stocks[0].symbol);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load stocks");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }

      try {
        const payload = await fetchMarketNews();
        if (!cancelled) setNews(payload.items);
      } catch (err) {
        if (!cancelled) {
          setNewsError(err instanceof Error ? err.message : "Unable to load news");
        }
      } finally {
        if (!cancelled) setNewsLoading(false);
      }
    }

    load();
    const timer = window.setInterval(load, 45_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
    // selected is only used to recover a missing ticker after the first load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadChart() {
      setChartLoading(true);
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
        return filtered.sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent));
    }
  }, [stocks, query, sort]);

  return (
    <div className="flex h-screen min-w-[1280px] flex-col overflow-hidden bg-[#070b14] text-slate-100">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.16),_transparent_55%)]" />
      <PcHeader
        title="AI and tech market desk"
        stocksTape={stocks?.stocks.length ? <PcTickerTape stocks={stocks.stocks} /> : null}
      />

      <main className="relative flex min-h-0 flex-1 flex-col gap-3 px-6 py-3">
        {error ? (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4">
            <p className="font-medium text-rose-100">Could not reach the market API</p>
            <p className="mt-1 text-sm text-rose-100/80">{error}</p>
            <p className="mt-2 text-xs text-rose-100/70">
              Start the Rust backend on port 8080, then refresh this page.
            </p>
          </div>
        ) : null}

        {stocks ? (
          <PcStatus source={stocks.source} fallbackReason={stocks.fallbackReason} asOf={stocks.asOf} />
        ) : null}

        {stocks?.stocks.length ? (
          <PcSessionStrip stocks={stocks.stocks} selected={selected} onSelect={setSelected} />
        ) : null}

        <section className="grid shrink-0 grid-cols-3 gap-3">
          <LeaderCard title="Top gainer" stock={stocks?.leaders.gainer} loading={loading} />
          <LeaderCard title="Top loser" stock={stocks?.leaders.loser} loading={loading} />
          <LeaderCard title="Most active" stock={stocks?.leaders.mostActive} loading={loading} />
        </section>

        <section className="grid min-h-0 flex-1 grid-cols-[320px_minmax(0,1fr)_340px] gap-4">
          <PcWatchlist
            stocks={visibleStocks}
            selected={selected}
            query={query}
            sort={sort}
            loading={loading}
            onQueryChange={setQuery}
            onSortChange={setSort}
            onSelect={setSelected}
          />

          <div className="flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto">
            <div className="shrink-0 rounded-2xl border border-white/10 bg-[#101624] px-5 py-3">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Selected name</p>
                  {selectedStock ? (
                    <>
                      <div className="mt-1 flex items-baseline gap-3">
                        <h2 className="text-3xl font-semibold">{selectedStock.symbol}</h2>
                        <span className="text-slate-400">{selectedStock.name}</span>
                      </div>
                      <div className="mt-1 flex items-baseline gap-3">
                        <span className="text-2xl font-medium">
                          {formatPrice(selectedStock.price, selectedStock.currency)}
                        </span>
                        <span className={changeTone(selectedStock.changePercent)}>
                          {formatChange(selectedStock.change)} ({formatPercent(selectedStock.changePercent)})
                        </span>
                      </div>
                    </>
                  ) : (
                    <p className="mt-2 text-slate-400">Select a ticker from the watchlist.</p>
                  )}
                </div>
                {selectedStock ? (
                  <Link
                    href={`/stocks/${selectedStock.symbol}`}
                    className="rounded-full border border-cyan-300/30 px-4 py-2 text-sm text-cyan-200 hover:bg-cyan-300/10"
                  >
                    Open {selectedStock.symbol} desk
                  </Link>
                ) : null}
              </div>
            </div>

            <PcChartPanel
              points={chartPoints}
              range={range}
              onRangeChange={setRange}
              loading={chartLoading}
              error={chartError}
            />
          </div>

          <aside className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#101624] p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">News</p>
            <h2 className="mb-3 shrink-0 text-lg font-semibold">Headlines for today’s leaders</h2>
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              <NewsFeed items={news} loading={newsLoading} error={newsError} />
            </div>
          </aside>
        </section>
      </main>
    </div>
  );
}

function LeaderCard({
  title,
  stock,
  loading,
}: {
  title: string;
  stock?: StockQuote | null;
  loading: boolean;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#101624] px-4 py-3">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{title}</p>
      {loading ? (
        <div className="mt-3 h-12 animate-pulse rounded-xl bg-white/5" />
      ) : stock ? (
        <div className="mt-2 flex items-end justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2">
              <h3 className="text-xl font-semibold">{stock.symbol}</h3>
              <span className={changeTone(stock.changePercent)}>{formatPercent(stock.changePercent)}</span>
            </div>
            <p className="text-sm text-slate-400">{stock.name}</p>
          </div>
          <p className="text-lg">{formatPrice(stock.price, stock.currency)}</p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-400">No quote available.</p>
      )}
    </div>
  );
}
