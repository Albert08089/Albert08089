"use client";

import Link from "next/link";

import { LoadPlaceholder } from "@/components/LoadPlaceholder";
import { NewsFeed } from "@/components/NewsFeed";
import { IPhoneBrand } from "@/components/iphone/IPhoneBrand";
import { IPhoneChart } from "@/components/iphone/IPhoneChart";
import { IPhoneSearch } from "@/components/iphone/IPhoneSearch";
import { IPhoneStatus } from "@/components/iphone/IPhoneStatus";
import { useStockPage } from "@/hooks/useStockPage";
import {
  changeTone,
  formatChange,
  formatMarketCap,
  formatPercent,
  formatPrice,
  formatVolume,
} from "@/lib/format";

export function IPhoneStock({ symbol }: { symbol: string }) {
  const page = useStockPage(symbol);

  return (
    <div className="min-h-dvh bg-[#070b14] text-slate-100">
      <header className="sticky top-0 z-20 border-b border-[#14a3a1]/25 bg-[#070b14]/95 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
        <div className="mb-3 flex items-center justify-between gap-3">
          <Link href="/" className="flex h-11 items-center text-sm text-[#7ad4d2]">
            ← Market
          </Link>
          <IPhoneBrand compact />
          <h1 className="min-w-16 text-right text-base font-semibold">{symbol}</h1>
        </div>
        <IPhoneSearch />
      </header>

      <main className="flex flex-col gap-4 px-4 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {page.error ? (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4">
            <p className="font-medium text-rose-100">Ticker unavailable</p>
            <p className="mt-1 text-sm text-rose-100/80">{page.error}</p>
          </div>
        ) : null}

        {page.source ? (
          <IPhoneStatus source={page.source} fallbackReason={page.fallbackReason} />
        ) : null}

        {page.loading ? (
          <LoadPlaceholder className="h-28 rounded-3xl" />
        ) : page.stock ? (
          <section className="load-reveal rounded-3xl border border-[#14a3a1]/20 bg-[#101624] p-4">
            <p className="text-sm text-slate-400">{page.stock.sector}</p>
            <h2 className="text-2xl font-semibold">{page.stock.name}</h2>
            <div className="mt-3 flex items-baseline justify-between gap-3">
              <span className="text-3xl">{formatPrice(page.stock.price, page.stock.currency)}</span>
              <span className={changeTone(page.stock.changePercent)}>
                {formatPercent(page.stock.changePercent)}
              </span>
            </div>
            <p className={`mt-1 text-sm ${changeTone(page.stock.changePercent)}`}>
              {formatChange(page.stock.change)} today
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-3">
              <Stat
                label="Day range"
                value={`${formatPrice(page.stock.dayLow)} – ${formatPrice(page.stock.dayHigh)}`}
              />
              <Stat label="Prev close" value={formatPrice(page.stock.previousClose)} />
              <Stat label="Volume" value={formatVolume(page.stock.volume)} />
              <Stat
                label="52-week"
                value={`${formatPrice(page.stock.fiftyTwoWeekLow)} – ${formatPrice(page.stock.fiftyTwoWeekHigh)}`}
              />
              {page.stock.marketCap ? (
                <Stat label="Market cap" value={formatMarketCap(page.stock.marketCap)} />
              ) : null}
              <Stat label="Exchange" value={page.stock.exchange ?? "US listing"} />
            </dl>
          </section>
        ) : null}

        <IPhoneChart
          points={page.points}
          range={page.range}
          onRangeChange={page.setRange}
          loading={page.chartLoading}
          error={page.chartError}
        />

        <section className="rounded-3xl border border-[#14a3a1]/20 bg-[#101624] p-4">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#7ad4d2]/80">News</p>
          <h2 className="mb-3 text-base font-semibold">Stories about {symbol}</h2>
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
    <div className="rounded-2xl border border-[#052d63]/70 bg-black/20 p-3">
      <dt className="text-[11px] uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-white">{value}</dd>
    </div>
  );
}
