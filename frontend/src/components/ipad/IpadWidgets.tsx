"use client";

import Link from "next/link";

import { LoadPlaceholder } from "@/components/LoadPlaceholder";
import { NewsFeed } from "@/components/NewsFeed";
import { Sparkline } from "@/components/Sparkline";
import { StockChart } from "@/components/StockChart";
import { StockSearch } from "@/components/StockSearch";
import {
  changeTone,
  formatChange,
  formatMarketCap,
  formatPercent,
  formatPrice,
  formatVolume,
} from "@/lib/format";
import type {
  ChartPoint,
  ChartRange,
  NewsItem,
  SortMode,
  StockQuote,
} from "@/lib/types";

import { IpadBrand } from "./IpadBrand";
import { IPAD_SORTS } from "./market";
import "./ipad.css";

export function IpadBoot() {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#070b14] text-slate-400"
      data-ipad-view="boot"
    >
      <IpadBrand href="/" />
      Loading iPad desk…
    </div>
  );
}

export function IpadTickerTape({ stocks }: { stocks: StockQuote[] }) {
  const loop = [...stocks, ...stocks];
  return (
    <div className="ipad-ticker overflow-hidden border-t border-white/5 bg-black/20">
      <div className="flex min-w-max animate-[ticker_40s_linear_infinite] gap-8 px-5 py-2 text-sm">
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

export function IpadMarketHeader({
  deskPathPrefix,
  stocks,
}: {
  deskPathPrefix: string;
  stocks?: StockQuote[];
}) {
  return (
    <header className="ipad-header relative border-b border-white/10">
      <div className="flex items-center justify-between gap-4 px-5 py-4">
        <div className="shrink-0">
          <IpadBrand href={deskPathPrefix === "/stocks" ? "/" : "/ipad"} />
        </div>
        <div className="w-[min(100%,22rem)] shrink-0">
          <StockSearch deskPathPrefix={deskPathPrefix} />
        </div>
      </div>
      {stocks?.length ? <IpadTickerTape stocks={stocks} /> : null}
    </header>
  );
}

export function IpadDeskHeader({
  symbol,
  deskPathPrefix,
}: {
  symbol: string;
  deskPathPrefix: string;
}) {
  const homeHref = deskPathPrefix === "/stocks" ? "/" : "/ipad";
  return (
    <header className="ipad-header border-b border-white/10">
      <div className="flex items-center justify-between gap-4 px-5 py-4">
        <div className="flex min-w-0 shrink items-center gap-4">
          <IpadBrand href={homeHref} compact />
          <h1 className="whitespace-nowrap text-2xl font-semibold">{symbol} desk</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-64 shrink-0">
            <StockSearch deskPathPrefix={deskPathPrefix} />
          </div>
          <Link
            href={homeHref}
            className="ipad-accent-btn inline-flex min-h-11 items-center rounded-full border border-white/10 px-4 text-sm text-slate-300 hover:text-white"
          >
            Back to market
          </Link>
        </div>
      </div>
    </header>
  );
}

export function IpadApiError({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-5">
      <p className="font-medium text-rose-100">Could not reach the market API</p>
      <p className="mt-1 text-sm text-rose-100/80">{message}</p>
      <p className="mt-2 text-xs text-rose-100/70">
        Start the Rust backend on port 8080, then refresh this page.
      </p>
    </div>
  );
}

export function IpadLeaderCard({
  title,
  stock,
  loading,
  onSelect,
}: {
  title: string;
  stock?: StockQuote | null;
  loading: boolean;
  onSelect?: (symbol: string) => void;
}) {
  const body = (
    <>
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{title}</p>
      {loading ? (
        <LoadPlaceholder className="mt-4 h-16 rounded-2xl" />
      ) : stock ? (
        <div className="load-reveal mt-3">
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
    </>
  );

  if (stock && onSelect) {
    return (
      <button
        type="button"
        onClick={() => onSelect(stock.symbol)}
        className="ipad-card ipad-card-hover min-h-11 shrink-0 rounded-3xl border border-white/10 bg-[#101624] p-4 text-left"
      >
        {body}
      </button>
    );
  }

  return <div className="ipad-card shrink-0 rounded-3xl border border-white/10 bg-[#101624] p-4">{body}</div>;
}

export function IpadSelectedQuote({
  stock,
  deskPathPrefix,
}: {
  stock: StockQuote | null;
  deskPathPrefix: string;
}) {
  return (
    <div className="ipad-card rounded-3xl border border-white/10 bg-[#101624] p-5">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Selected name</p>
      {stock ? (
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-baseline gap-3">
              <h2 className="text-3xl font-semibold">{stock.symbol}</h2>
              <span className="text-slate-400">{stock.name}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-baseline gap-3">
              <span className="text-2xl font-medium">{formatPrice(stock.price, stock.currency)}</span>
              <span className={changeTone(stock.changePercent)}>
                {formatChange(stock.change)} ({formatPercent(stock.changePercent)})
              </span>
            </div>
          </div>
          <Link
            href={`${deskPathPrefix}/${stock.symbol}`}
            className="ipad-accent-btn inline-flex min-h-11 items-center rounded-full border border-cyan-300/30 px-4 text-sm text-cyan-200 hover:bg-cyan-300/10"
          >
            Open {stock.symbol} desk
          </Link>
        </div>
      ) : (
        <p className="mt-2 text-slate-400">Select a ticker from the list.</p>
      )}
    </div>
  );
}

export function IpadChartPanel({
  points,
  range,
  onRangeChange,
  positive,
  loading,
  error,
}: {
  points: ChartPoint[];
  range: ChartRange;
  onRangeChange: (range: ChartRange) => void;
  positive: boolean;
  loading?: boolean;
  error?: string | null;
}) {
  return (
    <div data-ipad-chart="candlesticks">
      <StockChart
        points={points}
        range={range}
        onRangeChange={onRangeChange}
        positive={positive}
        loading={loading}
        error={error}
      />
    </div>
  );
}

export function IpadWatchlist({
  query,
  onQueryChange,
  sort,
  onSortChange,
  loading,
  stocks,
  selected,
  onSelect,
  columns,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  sort: SortMode;
  onSortChange: (value: SortMode) => void;
  loading: boolean;
  stocks: StockQuote[];
  selected: string;
  onSelect: (symbol: string) => void;
  columns: 1 | 2;
}) {
  return (
    <div className="ipad-card shrink-0 rounded-3xl border border-white/10 bg-[#101624] p-4">
      <div className="mb-3">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Universe</p>
        <h2 className="text-lg font-semibold">Top AI and tech stocks</h2>
      </div>
      <input
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Filter by ticker, name, or sector"
        className="ipad-input mb-3 min-h-11 w-full rounded-full border border-white/10 bg-black/20 px-4 text-sm outline-none ring-cyan-300/40 placeholder:text-slate-500 focus:ring"
      />
      <div className="mb-3 flex flex-wrap gap-2">
        {IPAD_SORTS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSortChange(item.id)}
            className={`min-h-11 rounded-full px-3 text-sm ${
              sort === item.id ? "ipad-sort-active bg-white text-slate-950" : "bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <LoadPlaceholder key={index} className="h-16 rounded-2xl" />
          ))}
        </div>
      ) : stocks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-400">
          No stocks match that filter.
        </div>
      ) : (
        <ul className={`load-reveal ${columns === 2 ? "grid grid-cols-2 gap-3" : "space-y-2"}`}>
          {stocks.map((stock) => (
            <li key={stock.symbol}>
              <button
                type="button"
                onClick={() => onSelect(stock.symbol)}
                className={`flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border px-3 py-2 text-left ${
                  stock.symbol === selected
                    ? "ipad-selected border-cyan-300/40 bg-cyan-400/10"
                    : "ipad-card-hover border-white/10 bg-black/20 hover:border-cyan-300/30"
                }`}
              >
                <span>
                  <span className="block font-medium text-white">{stock.symbol}</span>
                  <span className="block text-xs text-slate-500">{stock.name}</span>
                  <span className="mt-1 block text-sm">{formatPrice(stock.price, stock.currency)}</span>
                </span>
                <span className="flex flex-col items-end gap-1">
                  <span className={changeTone(stock.changePercent)}>{formatPercent(stock.changePercent)}</span>
                  <Sparkline
                    values={stock.sparkline}
                    positive={stock.changePercent >= 0}
                    className="h-8 w-20"
                  />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function IpadNewsPanel({
  items,
  loading,
  error,
  title,
  emptyMessage,
}: {
  items: NewsItem[];
  loading: boolean;
  error: string | null;
  title: string;
  emptyMessage?: string;
}) {
  return (
    <section className="ipad-card rounded-3xl border border-white/10 bg-[#101624] p-5">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">News</p>
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      <NewsFeed items={items} loading={loading} error={error} emptyMessage={emptyMessage} />
    </section>
  );
}

export function IpadDeskQuote({ stock }: { stock: StockQuote }) {
  return (
    <section className="ipad-card rounded-3xl border border-white/10 bg-[#101624] p-5">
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
    </section>
  );
}

export function IpadDeskStats({
  stock,
  columns,
}: {
  stock: StockQuote;
  columns: 2 | 4;
}) {
  const stats = [
    { label: "Day range", value: `${formatPrice(stock.dayLow)} – ${formatPrice(stock.dayHigh)}` },
    { label: "Previous close", value: formatPrice(stock.previousClose) },
    { label: "Volume", value: formatVolume(stock.volume) },
    {
      label: "52-week range",
      value: `${formatPrice(stock.fiftyTwoWeekLow)} – ${formatPrice(stock.fiftyTwoWeekHigh)}`,
    },
    ...(stock.marketCap ? [{ label: "Market cap", value: formatMarketCap(stock.marketCap) }] : []),
  ];

  return (
    <dl className={`grid gap-3 ${columns === 4 ? "grid-cols-4" : "grid-cols-2"}`}>
      {stats.map((stat) => (
        <div key={stat.label} className="ipad-card rounded-2xl border border-white/10 bg-black/20 p-4">
          <dt className="text-xs uppercase tracking-wide text-slate-500">{stat.label}</dt>
          <dd className="mt-1 text-sm text-white">{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}
