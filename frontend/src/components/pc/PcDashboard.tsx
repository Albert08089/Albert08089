"use client";

import Link from "next/link";

import { NewsFeed } from "@/components/NewsFeed";
import { PcChartPanel } from "@/components/pc/PcChartPanel";
import { PcHeader } from "@/components/pc/PcHeader";
import { PcStatus } from "@/components/pc/PcStatus";
import { PcTickerTape } from "@/components/pc/PcTickerTape";
import { PcWatchlist } from "@/components/pc/PcWatchlist";
import { useMarketHome } from "@/hooks/useMarketHome";
import { changeTone, formatChange, formatPercent, formatPrice } from "@/lib/format";
import type { StockQuote } from "@/lib/types";

export function PcDashboard() {
  const market = useMarketHome();

  return (
    <div className="flex h-screen min-w-[1280px] flex-col overflow-hidden bg-[#070b14] text-slate-100">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.16),_transparent_55%)]" />
      <PcHeader
        title="AI and tech market desk"
        stocksTape={
          market.stocks?.stocks.length ? (
            <PcTickerTape stocks={market.stocks.stocks} />
          ) : (
            <div className="h-[33px] animate-pulse border-t border-white/5 bg-white/5" />
          )
        }
      />

      <main className="relative flex min-h-0 flex-1 flex-col gap-3 px-6 py-3">
        {market.error ? (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4">
            <p className="font-medium text-rose-100">Could not reach the market API</p>
            <p className="mt-1 text-sm text-rose-100/80">{market.error}</p>
            <p className="mt-2 text-xs text-rose-100/70">
              Start the Rust backend on port 8080, then refresh this page.
            </p>
          </div>
        ) : null}

        {market.stocks ? (
          <PcStatus
            source={market.stocks.source}
            fallbackReason={market.stocks.fallbackReason}
            asOf={market.stocks.asOf}
          />
        ) : (
          <div className="h-[38px] shrink-0 animate-pulse rounded-xl bg-white/5" />
        )}

        <section className="grid shrink-0 grid-cols-3 gap-3">
          <LeaderCard title="Top gainer" stock={market.stocks?.leaders.gainer} loading={market.loading} />
          <LeaderCard title="Top loser" stock={market.stocks?.leaders.loser} loading={market.loading} />
          <LeaderCard title="Most active" stock={market.stocks?.leaders.mostActive} loading={market.loading} />
        </section>

        <section className="grid min-h-0 flex-1 grid-cols-[320px_minmax(0,1fr)_340px] gap-4">
          <PcWatchlist
            stocks={market.visibleStocks}
            selected={market.selected}
            query={market.query}
            sort={market.sort}
            loading={market.loading}
            onQueryChange={market.setQuery}
            onSortChange={market.setSort}
            onSelect={market.setSelected}
          />

          <div className="flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto">
            <div className="min-h-[118px] shrink-0 rounded-2xl border border-white/10 bg-[#101624] px-5 py-3">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Selected name</p>
                  {market.loading && !market.selectedStock ? (
                    <div className="mt-2 h-16 animate-pulse rounded-xl bg-white/5" />
                  ) : market.selectedStock ? (
                    <>
                      <div className="mt-1 flex items-baseline gap-3">
                        <h2 className="text-3xl font-semibold">{market.selectedStock.symbol}</h2>
                        <span className="text-slate-400">{market.selectedStock.name}</span>
                      </div>
                      <div className="mt-1 flex items-baseline gap-3">
                        <span className="text-2xl font-medium">
                          {formatPrice(market.selectedStock.price, market.selectedStock.currency)}
                        </span>
                        <span className={changeTone(market.selectedStock.changePercent)}>
                          {formatChange(market.selectedStock.change)} ({formatPercent(market.selectedStock.changePercent)})
                        </span>
                      </div>
                    </>
                  ) : (
                    <p className="mt-2 text-slate-400">Select a ticker from the watchlist.</p>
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

            <PcChartPanel
              points={market.chartPoints}
              range={market.range}
              onRangeChange={market.setRange}
              loading={market.chartLoading}
              error={market.chartError}
            />
          </div>

          <aside className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#101624] p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">News</p>
            <h2 className="mb-3 shrink-0 text-lg font-semibold">Headlines for today’s leaders</h2>
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              <NewsFeed items={market.news} loading={market.newsLoading} error={market.newsError} />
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
    <div className="h-[104px] rounded-2xl border border-white/10 bg-[#101624] px-4 py-3">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{title}</p>
      {loading ? (
        <div className="mt-2 h-12 animate-pulse rounded-xl bg-white/5" />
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
