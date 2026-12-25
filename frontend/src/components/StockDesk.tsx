"use client";

import Link from "next/link";

import { Brand } from "@/components/Brand";
import { NewsFeed } from "@/components/NewsFeed";
import { StockSearch } from "@/components/StockSearch";
import { StatusBanner } from "@/components/StatusBanner";
import { StockChart } from "@/components/StockChart";
import { useStockPage } from "@/hooks/useStockPage";
import {
  changeTone,
  formatChange,
  formatMarketCap,
  formatPercent,
  formatPrice,
  formatVolume,
} from "@/lib/format";

export function StockDesk({ symbol }: { symbol: string }) {
  const page = useStockPage(symbol);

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
        {page.error ? (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-5">
            <p className="font-medium text-rose-100">Ticker unavailable</p>
            <p className="mt-1 text-sm text-rose-100/80">{page.error}</p>
          </div>
        ) : null}

        {page.source ? <StatusBanner source={page.source} fallbackReason={page.fallbackReason} /> : null}

        {page.loading ? (
          <div className="h-28 animate-pulse rounded-3xl bg-white/5" />
        ) : page.stock ? (
          <section className="rounded-3xl border border-white/10 bg-[#101624] p-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-slate-400">{page.stock.sector}</p>
                <h2 className="text-3xl font-semibold">
                  {page.stock.name} <span className="text-slate-500">{page.stock.symbol}</span>
                </h2>
                <div className="mt-3 flex flex-wrap items-baseline gap-3">
                  <span className="text-3xl">{formatPrice(page.stock.price, page.stock.currency)}</span>
                  <span className={changeTone(page.stock.changePercent)}>
                    {formatChange(page.stock.change)} ({formatPercent(page.stock.changePercent)})
                  </span>
                </div>
              </div>
              <p className="text-sm text-slate-400">{page.stock.exchange ?? "US listing"}</p>
            </div>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Day range" value={`${formatPrice(page.stock.dayLow)} – ${formatPrice(page.stock.dayHigh)}`} />
              <Stat label="Previous close" value={formatPrice(page.stock.previousClose)} />
              <Stat label="Volume" value={formatVolume(page.stock.volume)} />
              <Stat
                label="52-week range"
                value={`${formatPrice(page.stock.fiftyTwoWeekLow)} – ${formatPrice(page.stock.fiftyTwoWeekHigh)}`}
              />
              {page.stock.marketCap ? (
                <Stat label="Market cap" value={formatMarketCap(page.stock.marketCap)} />
              ) : null}
            </dl>
          </section>
        ) : null}

        <StockChart
          points={page.points}
          range={page.range}
          onRangeChange={page.setRange}
          positive={(page.stock?.changePercent ?? 0) >= 0}
          loading={page.chartLoading}
          error={page.chartError}
        />

        <section className="rounded-3xl border border-white/10 bg-[#101624] p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">News</p>
          <h2 className="mb-4 text-lg font-semibold">Stories about {symbol}</h2>
          <NewsFeed
            items={page.news}
            loading={page.newsLoading}
            error={page.newsError}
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
