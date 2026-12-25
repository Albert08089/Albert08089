"use client";

import Link from "next/link";

import { Brand } from "@/components/Brand";
import { NewsFeed } from "@/components/NewsFeed";
import { StockSearch } from "@/components/StockSearch";
import { Sparkline } from "@/components/Sparkline";
import { StatusBanner } from "@/components/StatusBanner";
import { FloatingTickers } from "@/components/FloatingTickers";
import { StockChart } from "@/components/StockChart";
import { useMarketHome } from "@/hooks/useMarketHome";
import {
  changeTone,
  formatChange,
  formatPercent,
  formatPrice,
  formatVolume,
} from "@/lib/format";
import type { SortMode, StockQuote } from "@/lib/types";

const SORTS: { id: SortMode; label: string }[] = [
  { id: "movers", label: "Top movers" },
  { id: "gainers", label: "Gainers" },
  { id: "losers", label: "Losers" },
  { id: "active", label: "Most active" },
  { id: "name", label: "A–Z" },
];

export function Dashboard() {
  const market = useMarketHome();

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
        {market.stocks?.stocks.length ? <TickerTape stocks={market.stocks.stocks} /> : null}
      </header>

      <main className="relative mx-auto flex max-w-7xl flex-col gap-6 overflow-x-hidden px-4 py-6 sm:px-6">
        {market.error ? (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-5">
            <p className="font-medium text-rose-100">Could not reach the market API</p>
            <p className="mt-1 text-sm text-rose-100/80">{market.error}</p>
            <p className="mt-2 text-xs text-rose-100/70">
              Start the Rust backend on port 8080, then refresh this page.
            </p>
          </div>
        ) : null}

        {market.stocks ? (
          <StatusBanner
            source={market.stocks.source}
            fallbackReason={market.stocks.fallbackReason}
            asOf={market.stocks.asOf}
          />
        ) : null}

        {market.stocks?.stocks.length ? (
          <FloatingTickers stocks={market.stocks.stocks} onSelect={market.setSelected} />
        ) : null}

        <section className="grid gap-4 md:grid-cols-3">
          <LeaderCard title="Top gainer" stock={market.stocks?.leaders.gainer} loading={market.loading} />
          <LeaderCard title="Top loser" stock={market.stocks?.leaders.loser} loading={market.loading} />
          <LeaderCard title="Most active" stock={market.stocks?.leaders.mostActive} loading={market.loading} />
        </section>

        <section className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.9fr)]">
          <div className="min-w-0 space-y-6">
            <div className="rounded-3xl border border-white/10 bg-[#101624] p-5">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Selected name</p>
                  {market.selectedStock ? (
                    <>
                      <div className="mt-1 flex flex-wrap items-baseline gap-3">
                        <h2 className="text-3xl font-semibold">{market.selectedStock.symbol}</h2>
                        <span className="text-slate-400">{market.selectedStock.name}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-baseline gap-3">
                        <span className="text-2xl font-medium">
                          {formatPrice(market.selectedStock.price, market.selectedStock.currency)}
                        </span>
                        <span className={changeTone(market.selectedStock.changePercent)}>
                          {formatChange(market.selectedStock.change)} ({formatPercent(market.selectedStock.changePercent)})
                        </span>
                      </div>
                    </>
                  ) : (
                    <p className="mt-2 text-slate-400">Select a ticker from the list.</p>
                  )}
                </div>
                {market.selectedStock ? (
                  <Link
                    href={`/stocks/${market.selectedStock.symbol}`}
                    className="rounded-full border border-cyan-300/30 px-4 py-2 text-sm text-cyan-200 hover:bg-cyan-300/10"
                  >
                    Open {market.selectedStock.symbol} desk
                  </Link>
                ) : null}
              </div>
            </div>

            <StockChart
              points={market.chartPoints}
              range={market.range}
              onRangeChange={market.setRange}
              positive={(market.selectedStock?.changePercent ?? 0) >= 0}
              loading={market.chartLoading}
              error={market.chartError}
            />

            <div className="rounded-3xl border border-white/10 bg-[#101624] p-5">
              <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Universe</p>
                  <h2 className="text-lg font-semibold">Top AI and tech stocks</h2>
                </div>
                <input
                  value={market.query}
                  onChange={(event) => market.setQuery(event.target.value)}
                  placeholder="Filter by ticker, name, or sector"
                  className="w-full rounded-full border border-white/10 bg-black/20 px-4 py-2 text-sm outline-none ring-cyan-300/40 placeholder:text-slate-500 focus:ring lg:w-72"
                />
              </div>
              <div className="mb-4 flex flex-wrap gap-2">
                {SORTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => market.setSort(item.id)}
                    className={`rounded-full px-3 py-1 text-xs ${
                      market.sort === item.id
                        ? "bg-white text-slate-950"
                        : "bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {market.loading ? (
                <div className="space-y-2">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div key={index} className="h-14 animate-pulse rounded-2xl bg-white/5" />
                  ))}
                </div>
              ) : market.visibleStocks.length === 0 ? (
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
                      {market.visibleStocks.map((stock) => (
                        <tr
                          key={stock.symbol}
                          className={`cursor-pointer border-t border-white/5 hover:bg-white/[0.03] ${
                            stock.symbol === market.selected ? "bg-cyan-400/5" : ""
                          }`}
                          onClick={() => market.setSelected(stock.symbol)}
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
            <NewsFeed items={market.news} loading={market.newsLoading} error={market.newsError} />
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
