"use client";

import {
  IpadChartPanel,
  IpadDeskHeader,
  IpadDeskQuote,
  IpadDeskStats,
  IpadNewsPanel,
  IpadStatusSlot,
} from "../IpadWidgets";
import type { IpadDeskState } from "../useIpadDesk";

export function IpadLandscapeStockDesk({
  symbol,
  desk,
  deskPathPrefix,
  chartsActive = true,
}: {
  symbol: string;
  desk: IpadDeskState;
  deskPathPrefix: string;
  chartsActive?: boolean;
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
      className="flex h-screen flex-col overflow-hidden bg-[#070b14] pb-[env(safe-area-inset-bottom)] text-slate-100"
      data-ipad-view="landscape-desk"
    >
      <IpadDeskHeader symbol={symbol} deskPathPrefix={deskPathPrefix} />
      <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)] gap-4 px-4 py-4">
        <section className="flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto">
          {error ? (
            <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-5">
              <p className="font-medium text-rose-100">Ticker unavailable</p>
              <p className="mt-1 text-sm text-rose-100/80">{error}</p>
            </div>
          ) : null}

          <IpadStatusSlot source={source ?? undefined} fallbackReason={fallbackReason} />

          {loading ? (
            <div className="h-28 animate-pulse rounded-3xl bg-white/5" />
          ) : stock ? (
            <>
              <IpadDeskQuote stock={stock} />
              <IpadDeskStats stock={stock} columns={4} />
            </>
          ) : null}

          <IpadChartPanel
            points={points}
            range={range}
            onRangeChange={setRange}
            positive={(stock?.changePercent ?? 0) >= 0}
            loading={chartLoading}
            error={chartError}
            active={chartsActive}
          />
        </section>

        <aside className="min-h-0 overflow-y-auto">
          <IpadNewsPanel
            items={news}
            loading={newsLoading}
            error={newsError}
            title={`Stories about ${symbol}`}
            emptyMessage={`No recent headlines were found for ${symbol}.`}
          />
        </aside>
      </main>
    </div>
  );
}
