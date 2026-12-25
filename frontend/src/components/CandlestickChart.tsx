"use client";

import { useMemo, useRef, useState } from "react";

import {
  Candle3DMark,
  ChartBackdrop,
  ChartFloor,
  ChartGlows,
  ChartPriceGuides,
  ChartStageDefs,
  useChartStageIds,
} from "@/components/ChartStage";
import { ChartLegend } from "@/components/ChartLegend";
import { candleRange, toCandles } from "@/lib/candles";
import { formatPrice, formatTime } from "@/lib/format";
import type { ChartPoint } from "@/lib/types";

export function CandlestickChart({ points }: { points: ChartPoint[] }) {
  const candles = useMemo(() => toCandles(points), [points]);
  const { high, low } = candleRange(candles);
  const hostRef = useRef<HTMLDivElement>(null);
  const [scrub, setScrub] = useState<number | null>(null);
  const uid = useChartStageIds();

  const width = 720;
  const height = 360;
  const pad = { top: 18, right: 18, bottom: 28, left: 58 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const span = high - low || 1;
  const slot = candles.length > 0 ? plotW / candles.length : plotW;
  const bodyW = Math.max(2.4, Math.min(14, slot * 0.58));

  const yFor = (price: number) => pad.top + ((high - price) / span) * plotH;
  const xFor = (index: number) => pad.left + slot * index + slot / 2;

  const showAt = (clientX: number) => {
    const host = hostRef.current;
    if (!host || candles.length === 0) return;
    const rect = host.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * width;
    let best = 0;
    let bestDist = Infinity;
    candles.forEach((_, index) => {
      const dist = Math.abs(xFor(index) - x);
      if (dist < bestDist) {
        bestDist = dist;
        best = index;
      }
    });
    setScrub(best);
  };

  const active = scrub != null ? candles[scrub] : null;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
      <div
        ref={hostRef}
        className="chart-stage relative h-96 min-h-96 w-full min-w-0 shrink-0 overflow-hidden rounded-2xl sm:flex-1"
        onPointerMove={(event) => showAt(event.clientX)}
        onPointerDown={(event) => showAt(event.clientX)}
        onPointerLeave={() => setScrub(null)}
      >
        <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" role="img" aria-label="Candlestick chart">
          <ChartStageDefs uid={uid} />
          <ChartBackdrop uid={uid} width={width} height={height} />
          <ChartGlows uid={uid} candles={candles} xFor={xFor} yFor={yFor} plotWidth={plotW} />
          <ChartFloor uid={uid} width={width} height={height} pad={pad} />
          <ChartPriceGuides high={high} span={span} yFor={yFor} pad={pad} width={width} />
          <g filter={`url(#${uid}-candle-glow)`}>
            {candles.map((candle, index) => (
              <Candle3DMark
                key={`${candle.time}-${index}`}
                uid={uid}
                candle={candle}
                x={xFor(index)}
                bodyW={bodyW}
                yFor={yFor}
                active={scrub === index}
              />
            ))}
          </g>
          {active && scrub != null ? (
            <line
              x1={xFor(scrub)}
              x2={xFor(scrub)}
              y1={pad.top}
              y2={height - pad.bottom}
              stroke="#8ef0ff"
              strokeOpacity="0.75"
            />
          ) : null}
        </svg>
        {active && scrub != null ? (
          <div
            className="pointer-events-none absolute rounded-lg border border-cyan-300/30 bg-[#04101c]/95 px-2 py-1 text-xs text-slate-100"
            style={{
              left: `${Math.min(72, Math.max(4, (xFor(scrub) / width) * 100 - 12))}%`,
              top: 10,
            }}
          >
            {formatPrice(active.close)} · {formatTime(active.time)}
          </div>
        ) : null}
        <p className="pointer-events-none absolute bottom-3 left-3 text-[11px] text-slate-500">
          Slide along the chart to read the price at that time.
        </p>
      </div>
      <ChartLegend high={high} low={low} />
    </div>
  );
}
