"use client";

import { changeTone, formatPercent, formatPrice } from "@/lib/format";
import type { StockQuote } from "@/lib/types";

const CARD_COUNT = 8;

type PcSessionStripProps = {
  stocks: StockQuote[];
  selected?: string;
  onSelect?: (symbol: string) => void;
};

export function PcSessionStrip({ stocks, selected, onSelect }: PcSessionStripProps) {
  const visible = stocks.slice(0, CARD_COUNT);
  if (visible.length === 0) return null;

  return (
    <section className="shrink-0 rounded-2xl border border-white/10 bg-[#101624] p-3">
      <div className="mb-2 flex items-center justify-between gap-3 px-1">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Session quotes</p>
        <p className="text-xs text-slate-500">Click a ticker to load its chart.</p>
      </div>
      <ul className="grid grid-cols-8 gap-2">
        {visible.map((stock) => (
          <li key={stock.symbol}>
            <button
              type="button"
              onClick={() => onSelect?.(stock.symbol)}
              className={`flex w-full flex-col items-start rounded-xl border px-3 py-2 text-left ${
                stock.symbol === selected
                  ? "border-cyan-300/40 bg-cyan-400/10"
                  : "border-white/10 bg-[#070b14] hover:border-cyan-300/40"
              }`}
            >
              <span className="text-sm font-semibold text-white">{stock.symbol}</span>
              <span className="mt-0.5 text-xs text-slate-200">
                {formatPrice(stock.price, stock.currency)}
              </span>
              <span className={`mt-0.5 text-xs ${changeTone(stock.changePercent)}`}>
                {formatPercent(stock.changePercent)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
