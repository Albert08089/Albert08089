"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Brand } from "@/components/Brand";
import { NewsFeed } from "@/components/NewsFeed";
import { StockSearch } from "@/components/StockSearch";
import { Sparkline } from "@/components/Sparkline";
import { StatusBanner } from "@/components/StatusBanner";
import { FloatingTickers } from "@/components/FloatingTickers";
import { StockChart } from "@/components/StockChart";
import { fetchChart, fetchMarketNews, fetchStocks } from "@/lib/api";
import {
  changeTone,
  formatChange,
  formatPercent,
  formatPrice,
  formatVolume,
} from "@/lib/format";
import type {
  ChartRange,
  NewsItem,
  SortMode,
  StockQuote,
  StocksResponse,
} from "@/lib/types";

const SORTS: { id: SortMode; label: string }[] = [
  { id: "movers", label: "Top movers" },
  { id: "gainers", label: "Gainers" },
  { id: "losers", label: "Losers" },
  { id: "active", label: "Most active" },
  { id: "name", label: "A–Z" },
];

export function Dashboard() {
  const [stocks, setStocks] = useState<StocksResponse | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [selected, setSelected] = useState("NVDA");
  const [range, setRange] = useState<ChartRange>("1d");
  const [sort, setSort] = useState<SortMode>("movers");
  const [query, setQuery] = useState("");
  const [chartPoints, setChartPoints] = useState<{ time: number; close: number; open: number | null; high: number | null; low: number | null; volume: number | null }[]>([]);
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
        return filtered.sort(
          (a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent),
        );
    }
  }, [stocks, query, sort]);

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.16),_transparent_55%)]" />
      <header className="relative border-b border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <Brand href="/" />
            <h1 className="sr-only">modern trades market desk</h1>
          </div>
          <div className="flex w-full max-w-xl flex-col gap-2 sm:w-[28rem]">
            <StockSearch />
            <p className="hidden text-sm text-slate-400 sm:block">
              Top AI and tech names of the session, with price charts and headlines.
            </p>
          </div>
        </div>
        {stocks?.stocks.length ? <TickerTape stocks={stocks.stocks} /> : null}
      </header>

      <main className="relative mx-auto flex max-w-7xl flex-col gap-6 overflow-x-hidden px-4 py-6 sm:px-6">
        {error ? (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-5">
            <p className="font-medium text-rose-100">Could not reach the market API</p>
            <p className="mt-1 text-sm text-rose-100/80">{error}</p>
            <p className="mt-2 text-xs text-rose-100/70">
              Start the Rust backend on port 8080, then refresh this page.
            </p>
          </div>
        ) : null}

        {stocks ? (
          <StatusBanner
            source={stocks.source}
            fallbackReason={stocks.fallbackReason}
            asOf={stocks.asOf}
          />
        ) : null}

        {stocks?.stocks.length ? (
          <FloatingTickers stocks={stocks.stocks} onSelect={setSelected} />
        ) : null}

        <section className="grid gap-4 md:grid-cols-3">
          <LeaderCard title="Top gainer" stock={stocks?.leaders.gainer} loading={loading} />
          <LeaderCard title="Top loser" stock={stocks?.leaders.loser} loading={loading} />
          <LeaderCard title="Most active" stock={stocks?.leaders.mostActive} loading={loading} />
        </section>

        <section className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.9fr)]">
          <div className="min-w-0 space-y-6">
            <div className="rounded-3xl border border-white/10 bg-[#101624] p-5">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Selected name</p>
                  {selectedStock ? (
                    <>
                      <div className="mt-1 flex flex-wrap items-baseline gap-3">
                        <h2 className="text-3xl font-semibold">{selectedStock.symbol}</h2>
                        <span className="text-slate-400">{selectedStock.name}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-baseline gap-3">
                        <span className="text-2xl font-medium">
                          {formatPrice(selectedStock.price, selectedStock.currency)}
                        </span>
                        <span className={changeTone(selectedStock.changePercent)}>
                          {formatChange(selectedStock.change)} ({formatPercent(selectedStock.changePercent)})
                        </span>
                      </div>
                    </>
                  ) : (
                    <p className="mt-2 text-slate-400">Select a ticker from the list.</p>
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

            <StockChart
              points={chartPoints}
              range={range}
              onRangeChange={setRange}
              positive={(selectedStock?.changePercent ?? 0) >= 0}
              loading={chartLoading}
              error={chartError}
            />

            <div className="rounded-3xl border border-white/10 bg-[#101624] p-5">
              <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Universe</p>
                  <h2 className="text-lg font-semibold">Top AI and tech stocks</h2>
                </div>
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Filter by ticker, name, or sector"
                  className="w-full rounded-full border border-white/10 bg-black/20 px-4 py-2 text-sm outline-none ring-cyan-300/40 placeholder:text-slate-500 focus:ring lg:w-72"
                />
              </div>
              <div className="mb-4 flex flex-wrap gap-2">
                {SORTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSort(item.id)}
                    className={`rounded-full px-3 py-1 text-xs ${
                      sort === item.id
                        ? "bg-white text-slate-950"
                        : "bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {loading ? (
                <div className="space-y-2">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div key={index} className="h-14 animate-pulse rounded-2xl bg-white/5" />
                  ))}
                </div>
              ) : visibleStocks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-400">
                  No stocks match that filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-3 py-2 font-medium">Symbol</th>
                        <th className="px-3 py-2 font-medium">Last</th>
                        <th className="px-3 py-2 font-medium">Change</th>
                        <th className="px-3 py-2 font-medium">Volume</th>
                        <th className="px-3 py-2 font-medium">Trend</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleStocks.map((stock) => (
                        <tr
                          key={stock.symbol}
                          className={`cursor-pointer border-t border-white/5 hover:bg-white/[0.03] ${
                            stock.symbol === selected ? "bg-cyan-400/5" : ""
                          }`}
                          onClick={() => setSelected(stock.symbol)}
                        >
                          <td className="px-3 py-3">
                            <div className="font-medium text-white">{stock.symbol}</div>
                            <div className="text-xs text-slate-500">{stock.name}</div>
                          </td>
                          <td className="px-3 py-3">{formatPrice(stock.price, stock.currency)}</td>
                          <td className={`px-3 py-3 ${changeTone(stock.changePercent)}`}>
                            {formatPercent(stock.changePercent)}
                          </td>
                          <td className="px-3 py-3 text-slate-300">{formatVolume(stock.volume)}</td>
                          <td className="px-3 py-3">
                            <Sparkline
                              values={stock.sparkline}
                              positive={stock.changePercent >= 0}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <aside className="min-w-0 rounded-3xl border border-white/10 bg-[#101624] p-5">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">News</p>
            <h2 className="mb-4 text-lg font-semibold">Headlines for today’s leaders</h2>
            <NewsFeed items={news} loading={newsLoading} error={newsError} />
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
    <div className="rounded-3xl border border-white/10 bg-[#101624] p-5">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{title}</p>
      {loading ? (
        <div className="mt-4 h-16 animate-pulse rounded-2xl bg-white/5" />
      ) : stock ? (
        <div className="mt-3">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-2xl font-semibold">{stock.symbol}</h3>
            <span className={changeTone(stock.changePercent)}>{formatPercent(stock.changePercent)}</span>
          </div>
          <p className="mt-1 text-sm text-slate-400">{stock.name}</p>
          <p className="mt-3 text-lg">{formatPrice(stock.price, stock.currency)}</p>
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-400">No quote available.</p>
      )}
    </div>
  );
}

function TickerTape({ stocks }: { stocks: StockQuote[] }) {
  const loop = [...stocks, ...stocks];
  return (
    <div className="overflow-hidden border-t border-white/5 bg-black/20">
      <div className="flex min-w-max animate-[ticker_40s_linear_infinite] gap-8 px-6 py-2 text-xs">
        {loop.map((stock, index) => (
          <span key={`${stock.symbol}-${index}`} className="flex items-center gap-2 text-slate-300">
            <span className="font-semibold text-white">{stock.symbol}</span>
            <span>{formatPrice(stock.price, stock.currency)}</span>
            <span className={changeTone(stock.changePercent)}>{formatPercent(stock.changePercent)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
