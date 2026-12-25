"use client";

import { useEffect, useMemo, useRef, useState } from "react";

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

export function IPhoneCandlestickChart({ points }: { points: ChartPoint[] }) {
  const candles = useMemo(() => toCandles(points), [points]);
  const { high, low } = candleRange(candles);
  const hostRef = useRef<HTMLDivElement>(null);
  const [scrub, setScrub] = useState<number | null>(null);
  const [size, setSize] = useState({ width: 360, height: 260 });
  const uid = useChartStageIds();

  useEffect(() => {
    setScrub(null);
  }, [points]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const update = () => {
      const rect = host.getBoundingClientRect();
      setSize({
        width: Math.max(280, Math.round(rect.width)),
        height: Math.max(220, Math.round(rect.height)),
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  const width = size.width;
  const height = size.height;
  const pad = { top: 14, right: 12, bottom: 18, left: 54 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const span = high - low || 1;
  const slot = candles.length > 0 ? plotW / candles.length : plotW;
  const bodyW = Math.max(2.2, Math.min(10, slot * 0.58));

  const yFor = (price: number) => pad.top + ((high - price) / span) * plotH;
  const xFor = (index: number) => pad.left + slot * index + slot / 2;

  const showAt = (clientX: number) => {
    const host = hostRef.current;
    if (!host || candles.length === 0) return;
    const rect = host.getBoundingClientRect();
    const x = clientX - rect.left;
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
    <div className="flex flex-col gap-3">
      <div className="min-h-8 rounded-xl border border-white/10 bg-black/25 px-3 py-1.5 text-xs text-slate-200">
        {active ? (
          <span>
            {formatPrice(active.close)} · {formatTime(active.time)}
          </span>
        ) : (
          <span className="text-slate-500">Slide along the chart to read the price.</span>
        )}
      </div>
      <div
        ref={hostRef}
        className="chart-stage relative h-64 w-full touch-none overflow-hidden rounded-2xl"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          showAt(event.clientX);
        }}
        onPointerMove={(event) => {
          const captured = event.currentTarget.hasPointerCapture(event.pointerId);
          if (!captured && event.pointerType !== "mouse") return;
          showAt(event.clientX);
        }}
        onPointerUp={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
          if (event.pointerType !== "mouse") setScrub(null);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") setScrub(null);
        }}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full"
          role="img"
          aria-label="Candlestick chart"
        >
          <ChartStageDefs uid={uid} />
          <ChartBackdrop uid={uid} width={width} height={height} />
          <ChartGlows uid={uid} candles={candles} xFor={xFor} yFor={yFor} plotWidth={plotW} />
          <ChartFloor uid={uid} width={width} height={height} pad={pad} />
          <ChartPriceGuides high={high} span={span} yFor={yFor} pad={pad} width={width} fontSize={12} />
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
      </div>
      <ChartLegend high={high} low={low} />
    </div>
  );
}
