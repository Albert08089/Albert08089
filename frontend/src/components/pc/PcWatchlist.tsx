"use client";

import { LoadPlaceholder } from "@/components/LoadPlaceholder";
import { Sparkline } from "@/components/Sparkline";
import { changeTone, formatPercent, formatPrice, formatVolume } from "@/lib/format";
import type { SortMode, StockQuote } from "@/lib/types";

const SORTS: { id: SortMode; label: string }[] = [
  { id: "movers", label: "Movers" },
  { id: "gainers", label: "Gainers" },
  { id: "losers", label: "Losers" },
  { id: "active", label: "Active" },
  { id: "name", label: "A–Z" },
];

type PcWatchlistProps = {
  stocks: StockQuote[];
  selected: string;
  query: string;
  sort: SortMode;
  loading: boolean;
  onQueryChange: (query: string) => void;
  onSortChange: (sort: SortMode) => void;
  onSelect: (symbol: string) => void;
};

export function PcWatchlist({
  stocks,
  selected,
  query,
  sort,
  loading,
  onQueryChange,
  onSortChange,
  onSelect,
}: PcWatchlistProps) {
  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-[#1eb8b4]/20 bg-[#0d1524]">
      <div className="border-b border-[#1eb8b4]/15 p-4">
        <p className="text-xs uppercase tracking-[0.2em] text-[#7aa0c4]">Watchlist</p>
        <h2 className="mt-1 text-base font-semibold">AI and tech universe</h2>
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Filter ticker, name, sector"
          className="mt-3 w-full rounded-full border border-white/10 bg-black/20 px-3 py-2 text-sm outline-none ring-[#1eb8b4]/40 placeholder:text-slate-500 focus:ring"
        />
        <div className="mt-3 flex flex-nowrap gap-1.5 overflow-x-auto">
          {SORTS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSortChange(item.id)}
              className={`rounded-full px-2.5 py-1 text-[11px] ${
                sort === item.id
                  ? "bg-white text-slate-950"
                  : "bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading ? (
          <div className="space-y-2 p-3">
            {Array.from({ length: 8 }).map((_, index) => (
              <LoadPlaceholder key={index} className="h-12 rounded-xl" />
            ))}
          </div>
        ) : stocks.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-400">No stocks match that filter.</p>
        ) : (
          <table className="load-reveal w-full text-left text-sm">
            <thead className="sticky top-0 bg-[#0d1524] text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-2 font-medium">Symbol</th>
                <th className="px-2 py-2 font-medium">Last</th>
                <th className="px-3 py-2 text-right font-medium">%</th>
              </tr>
            </thead>
            <tbody>
              {stocks.map((stock) => (
                <tr
                  key={stock.symbol}
                  className={`cursor-pointer border-t border-white/5 hover:bg-white/[0.03] ${
                    stock.symbol === selected ? "bg-[#1eb8b4]/10" : ""
                  }`}
                  onClick={() => onSelect(stock.symbol)}
                >
                  <td className="px-3 py-2.5">
                    <div className="font-medium text-white">{stock.symbol}</div>
                    <div className="max-w-[8.5rem] truncate text-[11px] text-slate-500">{stock.name}</div>
                    <div className="mt-1 text-[11px] text-slate-500">{formatVolume(stock.volume)}</div>
                  </td>
                  <td className="px-2 py-2.5 align-top whitespace-nowrap">
                    <div>{formatPrice(stock.price, stock.currency)}</div>
                    <Sparkline
                      values={stock.sparkline}
                      positive={stock.changePercent >= 0}
                      className="mt-1 h-6 w-16"
                    />
                  </td>
                  <td className={`px-3 py-2.5 text-right align-top whitespace-nowrap ${changeTone(stock.changePercent)}`}>
                    {formatPercent(stock.changePercent)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
