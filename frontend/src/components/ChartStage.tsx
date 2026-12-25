"use client";

import { useId } from "react";

import type { Candle } from "@/lib/candles";
import {
  CHART_DOWN,
  CHART_DOWN_SIDE,
  CHART_DOWN_TOP,
  CHART_DOWN_WICK,
  CHART_GRID,
  CHART_LABEL,
  CHART_NAVY,
  CHART_UP,
  CHART_UP_SIDE,
  CHART_UP_TOP,
  CHART_UP_WICK,
  glowBlobs,
} from "@/lib/chartLook";
import { formatPrice } from "@/lib/format";

type Pad = { top: number; right: number; bottom: number; left: number };

export function useChartStageIds() {
  return useId().replace(/:/g, "");
}

export function ChartStageDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-navy`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#071a2c" />
        <stop offset="48%" stopColor={CHART_NAVY} />
        <stop offset="100%" stopColor="#020910" />
      </linearGradient>
      <linearGradient id={`${uid}-floor`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="rgba(10, 32, 52, 0.08)" />
        <stop offset="100%" stopColor="rgba(8, 22, 38, 0.72)" />
      </linearGradient>
      <linearGradient id={`${uid}-up-front`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#b6ffd4" />
        <stop offset="38%" stopColor={CHART_UP} />
        <stop offset="100%" stopColor="#1fbe68" />
      </linearGradient>
      <linearGradient id={`${uid}-down-front`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ffd7a0" />
        <stop offset="38%" stopColor={CHART_DOWN} />
        <stop offset="100%" stopColor="#d86a12" />
      </linearGradient>
      <radialGradient id={`${uid}-up-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={CHART_UP} stopOpacity="0.42" />
        <stop offset="55%" stopColor={CHART_UP} stopOpacity="0.12" />
        <stop offset="100%" stopColor={CHART_UP} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-down-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={CHART_DOWN} stopOpacity="0.46" />
        <stop offset="55%" stopColor={CHART_DOWN} stopOpacity="0.14" />
        <stop offset="100%" stopColor={CHART_DOWN} stopOpacity="0" />
      </radialGradient>
      <filter id={`${uid}-candle-glow`} x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="1.7" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter id={`${uid}-soft`} x="-20%" y="-40%" width="140%" height="180%">
        <feGaussianBlur stdDeviation="10" />
      </filter>
    </defs>
  );
}

export function ChartBackdrop({
  uid,
  width,
  height,
}: {
  uid: string;
  width: number;
  height: number;
}) {
  return <rect x="0" y="0" width={width} height={height} fill={`url(#${uid}-navy)`} />;
}

export function ChartFloor({
  uid,
  width,
  height,
  pad,
}: {
  uid: string;
  width: number;
  height: number;
  pad: Pad;
}) {
  const left = pad.left;
  const right = width - pad.right;
  const bottom = height - pad.bottom + 6;
  const horizon = bottom - Math.max(42, (height - pad.top - pad.bottom) * 0.26);
  const vanishX = (left + right) / 2;
  const rows = [0, 0.18, 0.38, 0.6, 0.82, 1];
  const cols = [-3, -2, -1, 0, 1, 2, 3];

  return (
    <g opacity="0.9">
      <polygon
        points={`${left - 8},${bottom} ${right + 8},${bottom} ${right - 28},${horizon} ${left + 28},${horizon}`}
        fill={`url(#${uid}-floor)`}
      />
      {rows.map((t) => {
        const y = horizon + (bottom - horizon) * t * t;
        const inset = (1 - t) * 36;
        return (
          <line
            key={`h-${t}`}
            x1={left + inset}
            x2={right - inset}
            y1={y}
            y2={y}
            stroke={CHART_GRID}
            strokeWidth={t === 1 ? 1.2 : 0.8}
          />
        );
      })}
      {cols.map((col) => {
        const xBottom = vanishX + col * ((right - left) / 6.4);
        return (
          <line
            key={`v-${col}`}
            x1={vanishX + col * 8}
            y1={horizon}
            x2={xBottom}
            y2={bottom}
            stroke={CHART_GRID}
            strokeWidth="0.8"
          />
        );
      })}
    </g>
  );
}

export function ChartGlows({
  uid,
  candles,
  xFor,
  yFor,
  plotWidth,
}: {
  uid: string;
  candles: Candle[];
  xFor: (index: number) => number;
  yFor: (price: number) => number;
  plotWidth: number;
}) {
  return (
    <g filter={`url(#${uid}-soft)`}>
      {glowBlobs(candles, xFor, yFor, plotWidth).map((blob, index) => (
        <ellipse
          key={`${blob.color}-${index}`}
          cx={blob.x}
          cy={blob.y}
          rx={blob.rx}
          ry={blob.ry}
          fill={blob.color === CHART_UP ? `url(#${uid}-up-glow)` : `url(#${uid}-down-glow)`}
        />
      ))}
    </g>
  );
}

export function ChartPriceGuides({
  high,
  span,
  yFor,
  pad,
  width,
  fontSize = 11,
}: {
  high: number;
  span: number;
  yFor: (price: number) => number;
  pad: Pad;
  width: number;
  fontSize?: number;
}) {
  return (
    <>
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
              stroke="rgba(126, 176, 204, 0.1)"
            />
            <text x={pad.left - 8} y={y + 4} textAnchor="end" fill={CHART_LABEL} fontSize={fontSize}>
              {formatPrice(price)}
            </text>
          </g>
        );
      })}
    </>
  );
}

export function Candle3DMark({
  uid,
  candle,
  x,
  bodyW,
  yFor,
  active,
}: {
  uid: string;
  candle: Candle;
  x: number;
  bodyW: number;
  yFor: (price: number) => number;
  active: boolean;
}) {
  const up = candle.up;
  const bodyTop = yFor(Math.max(candle.open, candle.close));
  const bodyBottom = yFor(Math.min(candle.open, candle.close));
  const bodyH = Math.max(1.8, bodyBottom - bodyTop);
  const dx = Math.max(2.2, Math.min(6.4, bodyW * 0.42));
  const dy = Math.max(1.6, Math.min(4.8, bodyW * 0.3));
  const left = x - bodyW / 2;
  const right = x + bodyW / 2;
  const side = up ? CHART_UP_SIDE : CHART_DOWN_SIDE;
  const top = up ? CHART_UP_TOP : CHART_DOWN_TOP;
  const wick = up ? CHART_UP_WICK : CHART_DOWN_WICK;
  const front = up ? `url(#${uid}-up-front)` : `url(#${uid}-down-front)`;

  return (
    <g opacity={active ? 1 : 0.97}>
      <ellipse
        cx={x + dx * 0.35}
        cy={yFor(candle.low) + dy + 2.4}
        rx={Math.max(3.2, bodyW * 0.72)}
        ry={2.2}
        fill="rgba(0,0,0,0.38)"
      />
      <line
        x1={x + dx}
        x2={x + dx}
        y1={yFor(candle.high) - dy}
        y2={yFor(candle.low) - dy}
        stroke={side}
        strokeWidth="1.05"
        opacity="0.4"
      />
      <line
        x1={x}
        x2={x}
        y1={yFor(candle.high)}
        y2={yFor(candle.low)}
        stroke={wick}
        strokeWidth="1.45"
        filter={`url(#${uid}-candle-glow)`}
      />
      <polygon
        points={`${right},${bodyTop} ${right + dx},${bodyTop - dy} ${right + dx},${bodyBottom - dy} ${right},${bodyBottom}`}
        fill={side}
      />
      <polygon
        points={`${left},${bodyTop} ${right},${bodyTop} ${right + dx},${bodyTop - dy} ${left + dx},${bodyTop - dy}`}
        fill={top}
      />
      <rect x={left} y={bodyTop} width={bodyW} height={bodyH} fill={front} />
      <rect
        x={left}
        y={bodyTop}
        width={Math.max(1, bodyW * 0.18)}
        height={bodyH}
        fill="rgba(255,255,255,0.26)"
      />
    </g>
  );
}
