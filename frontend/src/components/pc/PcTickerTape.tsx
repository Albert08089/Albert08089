"use client";

import { changeTone, formatPercent, formatPrice } from "@/lib/format";
import type { StockQuote } from "@/lib/types";

export function PcTickerTape({ stocks }: { stocks: StockQuote[] }) {
  const loop = [...stocks, ...stocks];
  return (
    <div className="overflow-hidden border-t border-[#1eb8b4]/15 bg-[#06101c]/80">
      <div className="flex min-w-max animate-[ticker_40s_linear_infinite] gap-8 px-6 py-2 text-xs">
        {loop.map((stock, index) => (
          <span key={`${stock.symbol}-${index}`} className="flex items-center gap-2 text-slate-300">
            <span className="font-semibold text-white">{stock.symbol}</span>
            <span>{formatPrice(stock.price, stock.currency)}</span>
            <span className={changeTone(stock.changePercent)}>{formatPercent(stock.changePercent)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
