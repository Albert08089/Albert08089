"use client";

import { useId } from "react";

import type { Candle } from "@/lib/candles";
import { CHART_DOWN, CHART_UP, glowBlobs } from "@/lib/chartLook";

export function useChartStageIds() {
  return useId().replace(/:/g, "");
}

export function ChartStageDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <radialGradient id={`${uid}-up-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={CHART_UP} stopOpacity="0.22" />
        <stop offset="55%" stopColor={CHART_UP} stopOpacity="0.06" />
        <stop offset="100%" stopColor={CHART_UP} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-down-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={CHART_DOWN} stopOpacity="0.24" />
        <stop offset="55%" stopColor={CHART_DOWN} stopOpacity="0.07" />
        <stop offset="100%" stopColor={CHART_DOWN} stopOpacity="0" />
      </radialGradient>
      <filter id={`${uid}-soft`} x="-20%" y="-40%" width="140%" height="180%">
        <feGaussianBlur stdDeviation="10" />
      </filter>
    </defs>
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
