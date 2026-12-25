import type { ChartPoint } from "@/lib/types";

export type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number | null;
  up: boolean;
};

function finite(value: number | null | undefined): number | null {
  return value != null && Number.isFinite(value) ? value : null;
}

export function toCandles(points: ChartPoint[]): Candle[] {
  let previousClose: number | null = null;
  const candles: Candle[] = [];
  for (const point of points) {
    if (!Number.isFinite(point.close)) continue;
    const open = finite(point.open) ?? previousClose ?? point.close;
    const high = Math.max(finite(point.high) ?? Math.max(open, point.close), open, point.close);
    const low = Math.min(finite(point.low) ?? Math.min(open, point.close), open, point.close);
    previousClose = point.close;
    candles.push({
      time: point.time,
      open,
      high,
      low,
      close: point.close,
      volume: point.volume,
      up: point.close >= open,
    });
  }
  return candles;
}

export function candleRange(candles: Candle[]) {
  if (candles.length === 0) return { high: 0, low: 0 };
  return {
    high: Math.max(...candles.map((candle) => candle.high)),
    low: Math.min(...candles.map((candle) => candle.low)),
  };
}
