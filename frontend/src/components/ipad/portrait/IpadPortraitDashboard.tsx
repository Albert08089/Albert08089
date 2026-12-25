"use client";

import { FloatingTickers } from "@/components/FloatingTickers";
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

export function IpadPortraitDashboard({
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
      className="relative min-h-screen bg-[#070b14] pb-[env(safe-area-inset-bottom)] text-slate-100"
      data-ipad-view="portrait-dashboard"
    >
      <div className="ipad-glow pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.16),_transparent_55%)]" />
      <IpadMarketHeader deskPathPrefix={deskPathPrefix} stocks={stocks?.stocks} />

      <main className="relative mx-auto flex max-w-4xl flex-col gap-4 px-5 py-5">
        {error ? <IpadApiError message={error} /> : null}
        {stocks ? (
          <StatusBanner source={stocks.source} fallbackReason={stocks.fallbackReason} asOf={stocks.asOf} />
        ) : null}

        <YoutubeEmbed />

        {stocks?.stocks.length ? (
          <FloatingTickers stocks={stocks.stocks} onSelect={setSelected} />
        ) : null}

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
