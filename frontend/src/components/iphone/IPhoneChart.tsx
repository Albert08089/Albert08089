"use client";

import { useState } from "react";

import { Chart3D } from "@/components/Chart3D";
import { LoadReveal } from "@/components/LoadReveal";
import { IPhoneCandlestickChart } from "@/components/iphone/IPhoneCandlestickChart";
import { useDeferredMount } from "@/hooks/useDeferredMount";
import type { ChartPoint, ChartRange } from "@/lib/types";

const RANGES: ChartRange[] = ["1d", "5d", "1mo", "3mo", "1y"];

type IPhoneChartProps = {
  points: ChartPoint[];
  range: ChartRange;
  onRangeChange: (range: ChartRange) => void;
  loading?: boolean;
  error?: string | null;
};

export function IPhoneChart({
  points,
  range,
  onRangeChange,
  loading,
  error,
}: IPhoneChartProps) {
  const [view, setView] = useState<"2d" | "3d">("2d");
  const chartReady = useDeferredMount(points.length > 0 && !error);
  const showChart = points.length > 0 && !error && chartReady;

  return (
    <section className="rounded-3xl border border-white/10 bg-[#101624] p-3">
      <div className="mb-3 flex items-end justify-between gap-3 px-1">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Price chart</p>
          <h2 className="text-base font-semibold text-white">Candlesticks</h2>
        </div>
        <div className="flex rounded-full border border-white/10 bg-black/20 p-1">
          {(["2d", "3d"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setView(value)}
              className={`min-h-9 min-w-11 rounded-full px-3 text-xs font-medium ${
                view === value ? "bg-white text-slate-950" : "text-slate-300"
              }`}
            >
              {value.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
        {RANGES.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => onRangeChange(value)}
            className={`min-h-9 shrink-0 rounded-full px-3 text-xs font-medium ${
              range === value ? "bg-cyan-400 text-slate-950" : "bg-white/5 text-slate-300"
            }`}
          >
            {value.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="chart-slot-phone">
        {error ? (
          <EmptyChart message={error} />
        ) : !showChart && (loading || points.length > 0) ? (
          <EmptyChart message="Loading chart…" />
        ) : points.length === 0 ? (
          <EmptyChart message="No chart points are available for this range." />
        ) : (
          <LoadReveal ready>
            <div className="relative">
              {loading ? (
                <p className="pointer-events-none absolute right-3 top-3 z-10 rounded-full bg-black/50 px-2 py-1 text-[11px] text-slate-300">
                  Updating chart…
                </p>
              ) : null}
              {view === "2d" ? <IPhoneCandlestickChart points={points} /> : <Chart3D points={points} />}
            </div>
          </LoadReveal>
        )}
      </div>
    </section>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex min-h-[22.5rem] items-center justify-center rounded-2xl border border-dashed border-white/10 text-sm text-slate-400">
      {message}
    </div>
  );
}
