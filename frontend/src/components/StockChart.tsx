"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Chart3D } from "@/components/Chart3D";
import { formatPrice, formatTime } from "@/lib/format";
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
  positive,
  loading,
  error,
}: StockChartProps) {
  const [view, setView] = useState<"3d" | "2d">("3d");
  const color = positive ? "#34d399" : "#fb7185";
  const data = points.map((point) => ({
    ...point,
    label: formatTime(point.time),
  }));

  return (
    <section className="rounded-3xl border border-white/10 bg-[#101624] p-5 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Price chart</p>
          <h2 className="text-lg font-semibold text-white">Intraday and historical trend</h2>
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
      ) : data.length === 0 && loading ? (
        <EmptyChart message="Loading chart…" />
      ) : data.length === 0 ? (
        <EmptyChart message="No chart points are available for this range." />
      ) : view === "3d" ? (
        <div className="relative">
          <Chart3D points={points} positive={positive} />
          {loading ? (
            <p className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/50 px-2 py-1 text-[11px] text-slate-300">
              Updating chart…
            </p>
          ) : null}
        </div>
      ) : (
        <div className="relative h-96 w-full">
          {loading ? (
            <p className="pointer-events-none absolute right-3 top-3 z-10 rounded-full bg-black/50 px-2 py-1 text-[11px] text-slate-300">
              Updating chart…
            </p>
          ) : null}
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                minTickGap={28}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={["auto", "auto"]}
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={64}
                tickFormatter={(value: number) => formatPrice(value)}
              />
              <Tooltip
                contentStyle={{
                  background: "#0b1220",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: 12,
                  color: "#e2e8f0",
                }}
                formatter={(value) => [formatPrice(Number(value ?? 0)), "Close"]}
              />
              <Area
                type="monotone"
                dataKey="close"
                stroke={color}
                fill="url(#priceFill)"
                strokeWidth={2}
                isAnimationActive
                animationDuration={700}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-96 items-center justify-center rounded-2xl border border-dashed border-white/10 text-sm text-slate-400">
      {message}
    </div>
  );
}
