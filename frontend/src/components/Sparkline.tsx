"use client";

import { useId } from "react";

import { CHART_DOWN, CHART_UP } from "@/lib/chartLook";

type SparklineProps = {
  values: number[];
  positive: boolean;
  className?: string;
};

export function Sparkline({ values, positive, className }: SparklineProps) {
  const uid = useId().replace(/:/g, "");

  if (values.length < 2) {
    return <div className={`h-10 w-24 ${className ?? ""}`} />;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const width = 120;
  const height = 40;
  const coords = values.map((value, index) => {
    const x = (index / (values.length - 1)) * width;
    const y = height - ((value - min) / span) * (height - 8) - 3;
    return { x, y };
  });
  const points = coords.map((point) => `${point.x},${point.y}`).join(" ");
  const area = `${coords[0].x},${height} ${points} ${coords[coords.length - 1].x},${height}`;
  const color = positive ? CHART_UP : CHART_DOWN;
  const shade = positive ? "#146b3c" : "#8a420c";

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className ?? "h-10 w-24"}
      aria-hidden="true"
      style={{ filter: `drop-shadow(0 0 1.4px ${color})` }}
    >
      <defs>
        <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.34" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${uid}-fill)`} />
      <polyline
        fill="none"
        stroke={shade}
        strokeWidth="2.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={points}
        transform="translate(0.7 1.35)"
        opacity="0.7"
      />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2.05"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={points}
      />
      <polyline
        fill="none"
        stroke="rgba(255,255,255,0.42)"
        strokeWidth="0.7"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={points}
      />
    </svg>
  );
}
