"use client";

import { useState } from "react";

import { CandlestickChart } from "@/components/CandlestickChart";
import { Chart3D } from "@/components/Chart3D";
import { LoadPlaceholder } from "@/components/LoadPlaceholder";
import type { ChartPoint, ChartRange } from "@/lib/types";

const RANGES: ChartRange[] = ["1d", "5d", "1mo", "3mo", "1y"];

type StockChartProps = {
  points: ChartPoint[];
  range: ChartRange;
  onRangeChange: (range: ChartRange) => void;
  positive: boolean;
  loading?: boolean;
  error?: string | null;
};

export function StockChart({
  points,
  range,
  onRangeChange,
  loading,
  error,
}: StockChartProps) {
  const [view, setView] = useState<"3d" | "2d">("3d");

  return (
    <section className="rounded-3xl border border-white/10 bg-[#101624] p-5 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Price chart</p>
          <h2 className="text-lg font-semibold text-white">Candlesticks</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-white/10 bg-black/20 p-1">
            {(["3d", "2d"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setView(value)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  view === value
                    ? "bg-white text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {value.toUpperCase()}
              </button>
            ))}
          </div>
          <div className="flex rounded-full border border-white/10 bg-black/20 p-1">
            {RANGES.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => onRangeChange(value)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  range === value
                    ? "bg-cyan-400 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {value.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error ? (
        <EmptyChart message={error} />
      ) : points.length === 0 && loading ? (
        <EmptyChart message="Loading chart…" loading />
      ) : points.length === 0 ? (
        <EmptyChart message="No chart points are available for this range." />
      ) : view === "3d" ? (
        <div className="relative">
          <Chart3D points={points} />
          {loading ? (
            <p className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/50 px-2 py-1 text-[11px] text-slate-300">
              Updating chart…
            </p>
          ) : null}
        </div>
      ) : (
        <div className="relative">
          {loading ? (
            <p className="pointer-events-none absolute right-3 top-3 z-10 rounded-full bg-black/50 px-2 py-1 text-[11px] text-slate-300">
              Updating chart…
            </p>
          ) : null}
          <CandlestickChart points={points} />
        </div>
      )}
    </section>
  );
}

function EmptyChart({ message, loading }: { message: string; loading?: boolean }) {
  return (
    <div className="relative flex h-96 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-white/10 text-sm text-slate-400">
      {loading ? <LoadPlaceholder className="load-shimmer-overlay inset-3 rounded-2xl" /> : null}
      <span className={loading ? "relative z-10" : undefined}>{message}</span>
    </div>
  );
}
