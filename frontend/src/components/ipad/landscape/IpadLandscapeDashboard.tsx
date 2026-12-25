"use client";

import { StatusBanner } from "@/components/StatusBanner";
import { YoutubeEmbed } from "@/components/YoutubeEmbed";

import {
  IpadApiError,
  IpadChartPanel,
  IpadLeaderCard,
  IpadMarketHeader,
  IpadNewsPanel,
  IpadSelectedQuote,
  IpadWatchlist,
} from "../IpadWidgets";
import type { IpadMarketState } from "../useIpadMarket";

export function IpadLandscapeDashboard({
  market,
  deskPathPrefix,
}: {
  market: IpadMarketState;
  deskPathPrefix: string;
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
      className="relative flex h-screen flex-col overflow-hidden bg-[#070b14] pb-[env(safe-area-inset-bottom)] text-slate-100"
      data-ipad-view="landscape-dashboard"
    >
      <div className="ipad-glow pointer-events-none absolute inset-x-0 top-0 h-56" />
      <IpadMarketHeader deskPathPrefix={deskPathPrefix} stocks={stocks?.stocks} />

      <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 py-3">
        {error ? <IpadApiError message={error} /> : null}
        {stocks ? (
          <StatusBanner source={stocks.source} fallbackReason={stocks.fallbackReason} asOf={stocks.asOf} />
        ) : null}

        <div className="shrink-0">
          <YoutubeEmbed compact />
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-[280px_minmax(0,1fr)_300px] gap-3">
          <aside className="flex min-h-0 flex-col gap-3 overflow-y-auto">
            <div className="grid shrink-0 grid-cols-1 gap-2">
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
            </div>
            <IpadWatchlist
              query={query}
              onQueryChange={setQuery}
              sort={sort}
              onSortChange={setSort}
              loading={loading}
              stocks={visibleStocks}
              selected={selected}
              onSelect={setSelected}
              columns={1}
            />
          </aside>

          <section className="flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto">
            <IpadSelectedQuote stock={selectedStock} deskPathPrefix={deskPathPrefix} />
            <IpadChartPanel
              points={chartPoints}
              range={range}
              onRangeChange={setRange}
              positive={(selectedStock?.changePercent ?? 0) >= 0}
              loading={chartLoading}
              error={chartError}
            />
          </section>

          <aside className="min-h-0 overflow-y-auto">
            <IpadNewsPanel
              items={news}
              loading={newsLoading}
              error={newsError}
              title="Headlines for today’s leaders"
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
