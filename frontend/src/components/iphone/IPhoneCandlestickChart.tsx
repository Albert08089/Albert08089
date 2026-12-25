"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { ChartLegend } from "@/components/ChartLegend";
import { candleRange, toCandles, type Candle } from "@/lib/candles";
import { formatPrice, formatTime } from "@/lib/format";
import type { ChartPoint } from "@/lib/types";

const UP = "#34d399";
const DOWN = "#fb7185";

export function IPhoneCandlestickChart({ points }: { points: ChartPoint[] }) {
  const candles = useMemo(() => toCandles(points), [points]);
  const { high, low } = candleRange(candles);
  const hostRef = useRef<HTMLDivElement>(null);
  const [scrub, setScrub] = useState<number | null>(null);
  const [size, setSize] = useState({ width: 360, height: 260 });

  useEffect(() => {
    setScrub(null);
  }, [points]);

  useLayoutEffect(() => {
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
  const pad = { top: 14, right: 10, bottom: 16, left: 54 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const span = high - low || 1;
  const slot = candles.length > 0 ? plotW / candles.length : plotW;
  const bodyW = Math.max(2.2, Math.min(10, slot * 0.62));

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
        className="relative h-64 w-full touch-none overflow-hidden rounded-2xl bg-[#070b14]"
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
          {[0, 0.5, 1].map((tick) => {
            const price = high - span * tick;
            const y = yFor(price);
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  x2={width - pad.right}
                  y1={y}
                  y2={y}
                  stroke="rgba(148,163,184,0.12)"
                />
                <text x={pad.left - 6} y={y + 4} textAnchor="end" fill="#cbd5e1" fontSize="12">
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
