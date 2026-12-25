"use client";

import { FloatingTickers } from "@/components/FloatingTickers";

import {
  IpadApiError,
  IpadChartPanel,
  IpadLeaderCard,
  IpadMarketHeader,
  IpadNewsPanel,
  IpadSelectedQuote,
  IpadStatusSlot,
  IpadWatchlist,
} from "../IpadWidgets";
import type { IpadMarketState } from "../useIpadMarket";

export function IpadPortraitDashboard({
  market,
  deskPathPrefix,
  chartsActive = true,
}: {
  market: IpadMarketState;
  deskPathPrefix: string;
  chartsActive?: boolean;
}) {
  const {
    stocks,
    news,
    selected,
    setSelected,
    range,
    setRange,
    sort,
    setSort,
    query,
    setQuery,
    chartPoints,
    loading,
    chartLoading,
    newsLoading,
    error,
    chartError,
    newsError,
    selectedStock,
    visibleStocks,
  } = market;

  return (
    <div
      className="min-h-screen bg-[#070b14] pb-[env(safe-area-inset-bottom)] text-slate-100"
      data-ipad-view="portrait-dashboard"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.16),_transparent_55%)]" />
      <IpadMarketHeader deskPathPrefix={deskPathPrefix} stocks={stocks?.stocks} />

      <main className="relative mx-auto flex max-w-4xl flex-col gap-4 px-5 py-5">
        {error ? <IpadApiError message={error} /> : null}
        <IpadStatusSlot
          source={stocks?.source}
          fallbackReason={stocks?.fallbackReason}
          asOf={stocks?.asOf}
        />

        {stocks?.stocks.length ? (
          <FloatingTickers stocks={stocks.stocks} onSelect={setSelected} />
        ) : (
          <div className="h-52 animate-pulse rounded-3xl bg-white/5" />
        )}

        <section className="grid grid-cols-3 gap-3">
          <IpadLeaderCard
            title="Top gainer"
            stock={stocks?.leaders.gainer}
            loading={loading}
            onSelect={setSelected}
          />
          <IpadLeaderCard
            title="Top loser"
            stock={stocks?.leaders.loser}
            loading={loading}
            onSelect={setSelected}
          />
          <IpadLeaderCard
            title="Most active"
            stock={stocks?.leaders.mostActive}
            loading={loading}
            onSelect={setSelected}
          />
        </section>

        <IpadSelectedQuote stock={selectedStock} deskPathPrefix={deskPathPrefix} />
        <IpadChartPanel
          points={chartPoints}
          range={range}
          onRangeChange={setRange}
          positive={(selectedStock?.changePercent ?? 0) >= 0}
          loading={chartLoading}
          error={chartError}
          active={chartsActive}
        />
        <IpadWatchlist
          query={query}
          onQueryChange={setQuery}
          sort={sort}
          onSortChange={setSort}
          loading={loading}
          stocks={visibleStocks}
          selected={selected}
          onSelect={setSelected}
          columns={2}
        />
        <IpadNewsPanel
          items={news}
          loading={newsLoading}
          error={newsError}
          title="Headlines for today’s leaders"
        />
      </main>
    </div>
  );
}
