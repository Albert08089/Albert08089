import { candleRange, type Candle } from "@/lib/candles";
import { formatPrice } from "@/lib/format";

// Work in CSS pixels so the WebGL scene, price guides and pointer share a scale.
export function chart3dLayout(candles: Candle[], width: number, height: number) {
  const { high, low } = candleRange(candles);
  const axisWidth = Math.max(68, Math.max(formatPrice(high).length, formatPrice(low).length) * 8 + 18);
  const left = 12;
  const top = 16;
  const bottom = height - 38;
  const plotWidth = Math.max(1, width - left - axisWidth);
  const slot = plotWidth / Math.max(1, candles.length);
  const xFor = (index: number) => left + (index + 0.5) * slot;
  const yFor = (price: number) =>
    high === low ? (top + bottom) / 2 : top + ((high - price) / (high - low)) * (bottom - top);
  const indexAt = (x: number) =>
    Math.max(0, Math.min(candles.length - 1, Math.floor((x - left) / slot)));

  const intervals = height < 210 ? 2 : 4;
  const prices = Array.from(
    { length: intervals + 1 },
    (_, i) => high - ((high - low) * i) / intervals,
  ).filter((price, i, ticks) => i === 0 || formatPrice(price) !== formatPrice(ticks[i - 1]));
  // Keep the end labels at the edges, even on a partial trading day.
  const intraday = candles.length > 0 && candles[candles.length - 1].time - candles[0].time < 86400;
  const timeCount = Math.min(candles.length, Math.max(2, Math.floor((plotWidth - slot) / 96) + 1), 5);
  const date = (i: number) => new Date(candles[i].time * 1000).toDateString();
  const timeIndices = Array.from({ length: timeCount }, (_, i) =>
    Math.round((i * (candles.length - 1)) / Math.max(1, timeCount - 1)),
  ).filter(
    (i, tick, ticks) =>
      intraday ||
      tick === 0 ||
      tick === ticks.length - 1 ||
      (date(i) !== date(ticks[tick - 1]) && date(i) !== date(candles.length - 1)),
  );
  return {
    high,
    low,
    left,
    top,
    bottom,
    plotWidth,
    slot,
    xFor,
    yFor,
    indexAt,
    prices,
    timeIndices,
    intraday,
  };
}
