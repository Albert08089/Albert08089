"use client";

import Link from "next/link";

import { Brand } from "@/components/Brand";
import { NewsFeed } from "@/components/NewsFeed";
import { Sparkline } from "@/components/Sparkline";
import { IPhoneChart } from "@/components/iphone/IPhoneChart";
import { IPhoneSearch } from "@/components/iphone/IPhoneSearch";
import { IPhoneStatus } from "@/components/iphone/IPhoneStatus";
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
  { id: "movers", label: "Movers" },
  { id: "gainers", label: "Gainers" },
  { id: "losers", label: "Losers" },
  { id: "active", label: "Active" },
  { id: "name", label: "A–Z" },
];

export function IPhoneHome() {
  const market = useMarketHome();
  const leaders = [
    { title: "Gainer", stock: market.stocks?.leaders.gainer },
    { title: "Loser", stock: market.stocks?.leaders.loser },
    { title: "Active", stock: market.stocks?.leaders.mostActive },
  ];

  return (
    <div className="min-h-dvh bg-[#070b14] text-slate-100">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#070b14]/95 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
        <div className="mb-3 flex items-center justify-between gap-3">
          <Brand compact />
        </div>
        <IPhoneSearch />
        <div className="mt-3 h-6">
          {market.stocks?.stocks.length ? (
            <IPhoneTickerTape stocks={market.stocks.stocks} />
          ) : (
            <div className="h-full animate-pulse rounded bg-white/5" />
          )}
        </div>
      </header>

      <main className="flex flex-col gap-4 px-4 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {market.error ? (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4">
            <p className="font-medium text-rose-100">Could not reach the market API</p>
            <p className="mt-1 text-sm text-rose-100/80">{market.error}</p>
          </div>
        ) : null}

        {market.stocks ? (
          <IPhoneStatus
            source={market.stocks.source}
            fallbackReason={market.stocks.fallbackReason}
            asOf={market.stocks.asOf}
          />
        ) : (
          <div className="min-h-[3.25rem] animate-pulse rounded-2xl bg-white/5" />
        )}

        <section className="grid grid-cols-3 gap-2">
          {leaders.map((item) => (
            <LeaderChip
              key={item.title}
              title={item.title}
              stock={item.stock}
              loading={market.loading}
              onSelect={market.setSelected}
            />
          ))}
        </section>

        <section className="min-h-[11.5rem] rounded-3xl border border-white/10 bg-[#101624] p-4">
          <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Selected name</p>
          {market.loading && !market.selectedStock ? (
            <div className="mt-3 h-28 animate-pulse rounded-2xl bg-white/5" />
          ) : market.selectedStock ? (
            <>
              <div className="mt-1 flex items-baseline justify-between gap-3">
                <h1 className="text-3xl font-semibold">{market.selectedStock.symbol}</h1>
                <span className={`text-lg ${changeTone(market.selectedStock.changePercent)}`}>
                  {formatPercent(market.selectedStock.changePercent)}
                </span>
              </div>
              <p className="text-sm text-slate-400">{market.selectedStock.name}</p>
              <p className="mt-2 text-2xl font-medium">
                {formatPrice(market.selectedStock.price, market.selectedStock.currency)}
              </p>
              <p className={`text-sm ${changeTone(market.selectedStock.changePercent)}`}>
                {formatChange(market.selectedStock.change)} today
              </p>
              <Link
                href={`/stocks/${market.selectedStock.symbol}`}
                className="mt-4 flex h-11 items-center justify-center rounded-2xl border border-cyan-300/30 text-sm text-cyan-200"
              >
                Open {market.selectedStock.symbol}
              </Link>
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-400">Select a ticker from the list.</p>
          )}
        </section>

        <IPhoneChart
          points={market.chartPoints}
          range={market.range}
          onRangeChange={market.setRange}
          loading={market.chartLoading}
          error={market.chartError}
        />

        <section className="rounded-3xl border border-white/10 bg-[#101624] p-4">
          <div className="mb-3">
            <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Universe</p>
            <h2 className="text-base font-semibold">AI and tech stocks</h2>
          </div>
          <input
            value={market.query}
            onChange={(event) => market.setQuery(event.target.value)}
            placeholder="Filter by ticker, name, or sector"
            className="mb-3 h-11 w-full rounded-2xl border border-white/10 bg-black/20 px-4 text-base outline-none ring-cyan-300/40 placeholder:text-slate-500 focus:ring"
          />
          <div className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
            {SORTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => market.setSort(item.id)}
                className={`min-h-9 shrink-0 rounded-full px-3 text-xs ${
                  market.sort === item.id ? "bg-white text-slate-950" : "bg-white/5 text-slate-300"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {market.loading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-16 animate-pulse rounded-2xl bg-white/5" />
              ))}
            </div>
          ) : market.visibleStocks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-slate-400">
              No stocks match that filter.
            </div>
          ) : (
            <ul className="divide-y divide-white/5">
              {market.visibleStocks.map((stock) => (
                <li key={stock.symbol}>
                  <button
                    type="button"
                    onClick={() => market.setSelected(stock.symbol)}
                    className={`flex min-h-16 w-full items-center gap-3 py-3 text-left ${
                      stock.symbol === market.selected ? "bg-cyan-400/5" : ""
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-white">{stock.symbol}</span>
                      <span className="block truncate text-xs text-slate-500">{stock.name}</span>
                    </span>
                    <Sparkline
                      values={stock.sparkline}
                      positive={stock.changePercent >= 0}
                      className="h-8 w-16"
                    />
                    <span className="w-[5.5rem] text-right">
                      <span className="block text-sm">{formatPrice(stock.price, stock.currency)}</span>
                      <span className={`block text-xs ${changeTone(stock.changePercent)}`}>
                        {formatPercent(stock.changePercent)}
                      </span>
                      <span className="block text-[11px] text-slate-500">
                        {formatVolume(stock.volume)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-white/10 bg-[#101624] p-4">
          <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">News</p>
          <h2 className="mb-3 text-base font-semibold">Headlines for today’s leaders</h2>
          <NewsFeed items={market.news} loading={market.newsLoading} error={market.newsError} />
        </section>
      </main>
    </div>
  );
}

function LeaderChip({
  title,
  stock,
  loading,
  onSelect,
}: {
  title: string;
  stock?: StockQuote | null;
  loading: boolean;
  onSelect: (symbol: string) => void;
}) {
  return (
    <button
      type="button"
      disabled={!stock}
      onClick={() => stock && onSelect(stock.symbol)}
      className="min-h-[5.5rem] min-w-0 rounded-2xl border border-white/10 bg-[#101624] px-2.5 py-3 text-left"
    >
      <p className="truncate text-[10px] uppercase tracking-[0.12em] text-slate-400">{title}</p>
      {loading ? (
        <div className="mt-3 h-10 animate-pulse rounded-xl bg-white/5" />
      ) : stock ? (
        <>
          <p className="mt-2 truncate text-base font-semibold text-white">{stock.symbol}</p>
          <p className={`truncate text-sm ${changeTone(stock.changePercent)}`}>
            {formatPercent(stock.changePercent)}
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm text-slate-400">—</p>
      )}
    </button>
  );
}

function IPhoneTickerTape({ stocks }: { stocks: StockQuote[] }) {
  const loop = [...stocks, ...stocks];
  return (
    <div className="overflow-hidden">
      <div className="flex min-w-max animate-[ticker_40s_linear_infinite] gap-6 text-xs">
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
