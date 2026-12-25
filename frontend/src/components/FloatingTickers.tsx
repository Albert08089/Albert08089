"use client";

import { changeTone, formatPercent, formatPrice } from "@/lib/format";
import type { StockQuote } from "@/lib/types";

type FloatingTickersProps = {
  stocks: StockQuote[];
  onSelect?: (symbol: string) => void;
};

const CARD_COUNT = 8;

export function FloatingTickers({ stocks, onSelect }: FloatingTickersProps) {
  const visible = stocks.slice(0, CARD_COUNT);
  if (visible.length === 0) return null;

  return (
    <section className="rounded-3xl border border-white/10 bg-[#101624] p-5">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Session quotes</p>
          <h2 className="text-lg font-semibold text-white">Tickers</h2>
        </div>
        <p className="text-xs text-slate-500">Select a ticker to load its chart.</p>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {visible.map((stock) => (
          <li key={stock.symbol}>
            <button
              type="button"
              onClick={() => onSelect?.(stock.symbol)}
              className="flex w-full flex-col items-start rounded-2xl border border-white/10 bg-[#070b14] px-4 py-3 text-left hover:border-cyan-300/40"
            >
              <span className="text-base font-semibold text-white">{stock.symbol}</span>
              <span className="mt-1 text-sm text-slate-200">
                {formatPrice(stock.price, stock.currency)}
              </span>
              <span className={`mt-1 text-sm ${changeTone(stock.changePercent)}`}>
                {formatPercent(stock.changePercent)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
