"use client";

import { LoadPlaceholder } from "@/components/LoadPlaceholder";
import { NewsFeed } from "@/components/NewsFeed";
import { PcChartPanel } from "@/components/pc/PcChartPanel";
import { PcHeader } from "@/components/pc/PcHeader";
import { PcStatus } from "@/components/pc/PcStatus";
import { useStockPage } from "@/hooks/useStockPage";
import {
  changeTone,
  formatChange,
  formatMarketCap,
  formatPercent,
  formatPrice,
  formatVolume,
} from "@/lib/format";

export function PcStockDesk({ symbol }: { symbol: string }) {
  const page = useStockPage(symbol);

  return (
    <div className="flex h-screen min-w-[1280px] flex-col overflow-hidden bg-[#070b14] text-slate-100">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,_rgba(30,184,180,0.16),_transparent_55%)]" />
      <PcHeader title={`${symbol} desk`} backHref="/" />

      <main className="relative flex min-h-0 flex-1 flex-col gap-3 px-6 py-3">
        {page.error ? (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4">
            <p className="font-medium text-rose-100">Ticker unavailable</p>
            <p className="mt-1 text-sm text-rose-100/80">{page.error}</p>
          </div>
        ) : null}

        {page.source ? <PcStatus source={page.source} fallbackReason={page.fallbackReason} /> : null}

        <section className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_360px] gap-4">
          <div className="flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto">
            {page.loading ? (
              <LoadPlaceholder className="h-28 rounded-2xl" />
            ) : page.stock ? (
              <section className="load-reveal shrink-0 rounded-2xl border border-[#1eb8b4]/20 bg-[#0d1524] p-5">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-sm text-slate-400">{page.stock.sector}</p>
                    <h2 className="text-3xl font-semibold">
                      {page.stock.name} <span className="text-slate-500">{page.stock.symbol}</span>
                    </h2>
                    <div className="mt-3 flex items-baseline gap-3">
                      <span className="text-3xl">{formatPrice(page.stock.price, page.stock.currency)}</span>
                      <span className={changeTone(page.stock.changePercent)}>
                        {formatChange(page.stock.change)} ({formatPercent(page.stock.changePercent)})
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-slate-400">{page.stock.exchange ?? "US listing"}</p>
                </div>
                <dl className="mt-5 grid grid-cols-5 gap-3">
                  <Stat label="Day range" value={`${formatPrice(page.stock.dayLow)} – ${formatPrice(page.stock.dayHigh)}`} />
                  <Stat label="Previous close" value={formatPrice(page.stock.previousClose)} />
                  <Stat label="Volume" value={formatVolume(page.stock.volume)} />
                  <Stat
                    label="52-week range"
                    value={`${formatPrice(page.stock.fiftyTwoWeekLow)} – ${formatPrice(page.stock.fiftyTwoWeekHigh)}`}
                  />
                  <Stat label="Market cap" value={formatMarketCap(page.stock.marketCap)} />
                </dl>
              </section>
            ) : null}

            <PcChartPanel
              points={page.points}
              range={page.range}
              onRangeChange={page.setRange}
              loading={page.chartLoading}
              error={page.chartError}
            />
          </div>

          <aside className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-[#1eb8b4]/20 bg-[#0d1524] p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-[#7aa0c4]">News</p>
            <h2 className="mb-3 shrink-0 text-lg font-semibold">Stories about {symbol}</h2>
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              <NewsFeed
                items={page.news}
                loading={page.newsLoading}
                error={page.newsError}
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
