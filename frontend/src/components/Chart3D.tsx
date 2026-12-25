"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CandleMeshes } from "@/components/CandleMeshes";
import { toCandles } from "@/lib/candles";
import { chart3dLayout } from "@/lib/chart3dLayout";
import { CHART_DOWN, CHART_UP } from "@/lib/chartLook";
import { formatPrice, formatTime } from "@/lib/format";
import type { ChartPoint } from "@/lib/types";

export function Chart3D({ points }: { points: ChartPoint[] }) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const onError = useCallback(() => setFailed(true), []);
  const [index, setIndex] = useState<number | null>(null);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const candles = useMemo(() => toCandles(points), [points]);
  const hasData = candles.length > 0;
  const layout = useMemo(() => chart3dLayout(candles, width, height), [candles, width, height]);
  const { high, low, left, top, bottom, plotWidth, xFor, yFor, indexAt, prices, timeIndices } = layout;
  const timeFormat = useMemo(() => {
    return new Intl.DateTimeFormat(
      "en-US",
      layout.intraday ? { hour: "numeric", minute: "2-digit" } : { month: "short", day: "numeric" },
    );
  }, [layout.intraday]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      setSize({ width: element.clientWidth, height: element.clientHeight });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [failed, hasData]);

  useEffect(() => setIndex(null), [candles]);

  if (failed) {
    return (
      <div className="chart-stage flex h-72 items-center justify-center rounded-2xl border border-white/10 text-sm text-slate-400 sm:h-[340px]">
        3D charts need WebGL in this browser.
      </div>
    );
  }
  const active = index === null ? null : candles[index];
  const selected = active ?? candles.at(-1);
  if (!selected) return <p>No chart points are available for this range.</p>;
  const accent = selected.up ? CHART_UP : CHART_DOWN;
  const priceY = yFor(selected.close);
  const right = left + plotWidth;
  const showAt = (event: React.PointerEvent<HTMLDivElement>) => {
    setIndex(indexAt(event.clientX - event.currentTarget.getBoundingClientRect().left));
  };

  return (
    <div className="chart-stage overflow-hidden rounded-2xl border border-cyan-100/10 tabular-nums">
      <div className="flex min-h-11 flex-wrap items-center gap-x-4 border-b border-white/[0.07] px-3 py-2 text-xs text-slate-300">
        {active ? (
          <>
            <strong className="text-sm" style={{ color: accent }}>
              {formatPrice(active.close)}
            </strong>
            <span>{formatTime(active.time)}</span>
          </>
        ) : (
          <>
            <span>
              High <strong className="ml-1 text-sm text-white">{formatPrice(high)}</strong>
            </span>
            <span>
              Low <strong className="ml-1 text-sm text-white">{formatPrice(low)}</strong>
            </span>
            <span className="ml-auto hidden text-slate-400 sm:block">Slide for price</span>
          </>
        )}
      </div>
      <div
        ref={host}
        className="chart-3d-plot relative h-72 cursor-crosshair touch-pan-y select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-300 sm:h-[340px]"
        role="slider"
        tabIndex={0}
        aria-label="3D candlesticks, inspect price by time"
        aria-valuemin={0}
        aria-valuemax={candles.length - 1}
        aria-valuenow={Math.min(index ?? candles.length - 1, candles.length - 1)}
        aria-valuetext={
          width ? `${formatPrice(selected.close)} · ${formatTime(selected.time)}` : undefined
        }
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          showAt(event);
        }}
        onPointerMove={showAt}
        onPointerLeave={() => setIndex(null)}
        onPointerCancel={() => setIndex(null)}
        onBlur={() => setIndex(null)}
        onKeyDown={(event) => {
          const last = candles.length - 1;
          const current = index ?? last;
          switch (event.key) {
            case "Home":
              setIndex(0);
              break;
            case "End":
              setIndex(last);
              break;
            case "ArrowLeft":
            case "ArrowDown":
              setIndex(Math.max(0, current - 1));
              break;
            case "ArrowRight":
            case "ArrowUp":
              setIndex(Math.min(last, current + 1));
              break;
            case "Escape":
              setIndex(null);
              break;
            default:
              return;
          }
          event.preventDefault();
        }}
      >
        {width > 0 && height > 0 && (
          <>
            <svg className="absolute inset-0 h-full w-full" aria-hidden="true" shapeRendering="geometricPrecision">
              <g stroke="#8fd4ee" strokeOpacity="0.2" strokeWidth="1" vectorEffect="non-scaling-stroke">
                {[0, 0.15, 0.36, 0.64, 1].map((t) => (
                  <line
                    key={t}
                    x1={left}
                    x2={right}
                    y1={bottom - 25 + t * 36}
                    y2={bottom - 25 + t * 36}
                  />
                ))}
                {Array.from({ length: 13 }, (_, i) => (
                  <line
                    key={i}
                    x1={left + plotWidth * (0.19 + i * 0.052)}
                    x2={left + (plotWidth * i) / 12}
                    y1={bottom - 25}
                    y2={bottom + 11}
                  />
                ))}
              </g>
              {timeIndices.map((i, tick) => (
                <g key={i}>
                  <line
                    x1={xFor(i)}
                    x2={xFor(i)}
                    y1={top}
                    y2={bottom}
                    stroke="#92c3da"
                    strokeOpacity="0.14"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                  <text
                    x={xFor(i)}
                    y={height - 9}
                    fill="#b1c6d8"
                    fontSize={12}
                    textAnchor={
                      timeIndices.length === 1
                        ? "middle"
                        : tick === 0
                          ? "start"
                          : tick === timeIndices.length - 1
                            ? "end"
                            : "middle"
                    }
                  >
                    {timeFormat.format(candles[i].time * 1000)}
                  </text>
                </g>
              ))}
              {prices.map(
                (price, tick) =>
                  Math.abs(yFor(price) - priceY) >= 23 &&
                  formatPrice(price) !== formatPrice(selected.close) && (
                    <g key={tick}>
                      <line
                        x1={left}
                        x2={right}
                        y1={yFor(price)}
                        y2={yFor(price)}
                        stroke="#92c3da"
                        strokeOpacity="0.22"
                        strokeWidth="1"
                        vectorEffect="non-scaling-stroke"
                      />
                      <text
                        x={width - 9}
                        y={yFor(price) + 4}
                        textAnchor="end"
                        fill="#bfd0e0"
                        fontSize={12}
                      >
                        {formatPrice(price)}
                      </text>
                    </g>
                  ),
              )}
              <line
                x1={left}
                x2={right}
                y1={priceY}
                y2={priceY}
                stroke={accent}
                strokeOpacity="0.72"
                strokeWidth="1"
                strokeDasharray="3 3"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <CandleMeshes
              candles={candles}
              layout={layout}
              width={width}
              height={height}
              onError={onError}
            />
            <span
              className="absolute right-1 -translate-y-1/2 rounded-md px-1.5 py-1 text-xs font-semibold text-slate-950"
              style={{ top: priceY, background: accent }}
            >
              {formatPrice(selected.close)}
            </span>
            {active && index !== null && (
              <div
                className="absolute w-px bg-cyan-100/60"
                style={{ left: xFor(index), top, bottom: height - bottom }}
              >
                <span
                  className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-slate-900"
                  style={{ top: priceY - top }}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
