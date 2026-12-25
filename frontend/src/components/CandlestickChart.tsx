"use client";

import { useMemo, useRef, useState } from "react";

import { ChartLegend } from "@/components/ChartLegend";
import { candleRange, toCandles, type Candle } from "@/lib/candles";
import { formatPrice, formatTime } from "@/lib/format";
import type { ChartPoint } from "@/lib/types";

const UP = "#34d399";
const DOWN = "#fb7185";

export function CandlestickChart({ points }: { points: ChartPoint[] }) {
  const candles = useMemo(() => toCandles(points), [points]);
  const { high, low } = candleRange(candles);
  const hostRef = useRef<HTMLDivElement>(null);
  const [scrub, setScrub] = useState<number | null>(null);

  const width = 720;
  const height = 360;
  const pad = { top: 18, right: 16, bottom: 28, left: 58 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const span = high - low || 1;
  const slot = candles.length > 0 ? plotW / candles.length : plotW;
  const bodyW = Math.max(2.4, Math.min(14, slot * 0.62));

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
        className="relative h-96 min-h-96 w-full min-w-0 shrink-0 overflow-hidden rounded-2xl bg-[#070b14] sm:flex-1"
        onPointerMove={(event) => showAt(event.clientX)}
        onPointerDown={(event) => showAt(event.clientX)}
        onPointerLeave={() => setScrub(null)}
      >
        <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" role="img" aria-label="Candlestick chart">
          {[0, 0.5, 1].map((tick) => {
            const price = high - span * tick;
            const y = yFor(price);
            return (
              <g key={tick}>
                <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="rgba(148,163,184,0.12)" />
                <text x={pad.left - 8} y={y + 4} textAnchor="end" fill="#94a3b8" fontSize="11">
                  {formatPrice(price)}
                </text>
              </g>
            );
          })}
          {candles.map((candle, index) => (
            <CandleMark
              key={`${candle.time}-${index}`}
              candle={candle}
              x={xFor(index)}
              bodyW={bodyW}
              yFor={yFor}
              active={scrub === index}
            />
          ))}
          {active && scrub != null ? (
            <line
              x1={xFor(scrub)}
              x2={xFor(scrub)}
              y1={pad.top}
              y2={height - pad.bottom}
              stroke="#67e8f9"
              strokeOpacity="0.7"
            />
          ) : null}
        </svg>
        {active && scrub != null ? (
          <div
            className="pointer-events-none absolute rounded-lg border border-cyan-300/30 bg-[#0b1220]/95 px-2 py-1 text-xs text-slate-100"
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

function CandleMark({
  candle,
  x,
  bodyW,
  yFor,
  active,
}: {
  candle: Candle;
  x: number;
  bodyW: number;
  yFor: (price: number) => number;
  active: boolean;
}) {
  const color = candle.up ? UP : DOWN;
  const bodyTop = yFor(Math.max(candle.open, candle.close));
  const bodyBottom = yFor(Math.min(candle.open, candle.close));
  const bodyH = Math.max(1.6, bodyBottom - bodyTop);
  return (
    <g opacity={active ? 1 : 0.96}>
      <line x1={x} x2={x} y1={yFor(candle.high)} y2={yFor(candle.low)} stroke={color} strokeWidth="1.4" />
      <rect
        x={x - bodyW / 2}
        y={bodyTop}
        width={bodyW}
        height={bodyH}
        fill={color}
        stroke={color}
        strokeWidth="0.6"
      />
    </g>
  );
}
