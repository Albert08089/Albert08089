"use client";

import { LoadPlaceholder } from "@/components/LoadPlaceholder";
import { StatusBanner } from "@/components/StatusBanner";

import {
  IpadChartPanel,
  IpadDeskHeader,
  IpadDeskQuote,
  IpadDeskStats,
  IpadNewsPanel,
} from "../IpadWidgets";
import type { IpadDeskState } from "../useIpadDesk";

export function IpadPortraitStockDesk({
  symbol,
  desk,
  deskPathPrefix,
}: {
  symbol: string;
  desk: IpadDeskState;
  deskPathPrefix: string;
}) {
  const {
    stock,
    news,
    points,
    range,
    setRange,
    source,
    fallbackReason,
    loading,
    chartLoading,
    newsLoading,
    error,
    chartError,
    newsError,
  } = desk;

  return (
    <div
      className="relative min-h-screen bg-[#070b14] pb-[env(safe-area-inset-bottom)] text-slate-100"
      data-ipad-view="portrait-desk"
    >
      <div className="ipad-glow pointer-events-none absolute inset-x-0 top-0 h-56" />
      <IpadDeskHeader symbol={symbol} deskPathPrefix={deskPathPrefix} />
      <main className="mx-auto flex max-w-4xl flex-col gap-4 px-5 py-5">
        {error ? (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-5">
            <p className="font-medium text-rose-100">Ticker unavailable</p>
            <p className="mt-1 text-sm text-rose-100/80">{error}</p>
          </div>
        ) : null}

        {source ? <StatusBanner source={source} fallbackReason={fallbackReason} /> : null}

        {loading ? (
          <LoadPlaceholder className="h-28 rounded-3xl" />
        ) : stock ? (
          <div className="load-reveal flex flex-col gap-4">
            <IpadDeskQuote stock={stock} />
            <IpadDeskStats stock={stock} columns={2} />
          </div>
        ) : null}

        <IpadChartPanel
          points={points}
          range={range}
          onRangeChange={setRange}
          positive={(stock?.changePercent ?? 0) >= 0}
          loading={chartLoading}
          error={chartError}
        />

        <IpadNewsPanel
          items={news}
          loading={newsLoading}
          error={newsError}
          title={`Stories about ${symbol}`}
          emptyMessage={`No recent headlines were found for ${symbol}.`}
        />
      </main>
    </div>
  );
}
