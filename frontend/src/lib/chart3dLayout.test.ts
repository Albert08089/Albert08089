import { describe, expect, it } from "vitest";

import { toCandles } from "@/lib/candles";
import { chart3dLayout } from "@/lib/chart3dLayout";

const candles = toCandles(
  Array.from({ length: 78 }, (_, i) => ({
    time: i * 300,
    open: 102,
    close: i % 2 ? 103 : 101,
    high: 104,
    low: 100,
    volume: null,
  })),
);

describe("3D price and time layout", () => {
  it.each([
    [330, 288],
    [500, 163],
    [980, 340],
  ])("aligns price guides and hit targets at %d × %d", (width, height) => {
    const { indexAt, xFor, yFor, top, bottom, timeIndices } = chart3dLayout(candles, width, height);
    expect(yFor(104)).toBe(top);
    expect(yFor(100)).toBe(bottom);
    expect(yFor(102)).toBe((top + bottom) / 2);
    expect(xFor(0)).toBeGreaterThan(0);
    expect(xFor(77)).toBeLessThan(width - 68);
    expect(indexAt(-10)).toBe(0);
    expect(indexAt(width + 10)).toBe(77);
    candles.forEach((_, i) => expect(indexAt(xFor(i))).toBe(i));
    expect(timeIndices[0]).toBe(0);
    expect(timeIndices.at(-1)).toBe(77);
    timeIndices.slice(1).forEach((i, tick) => {
      expect(xFor(i) - xFor(timeIndices[tick])).toBeGreaterThan(85);
    });
  });

  it("centers a flat series without repeating a tick or dividing by zero", () => {
    const flat = [{ ...candles[0], high: 102, open: 102, low: 102, close: 102 }];
    const layout = chart3dLayout(flat, 330, 288);
    expect(layout.timeIndices).toEqual([0]);
    expect(layout.prices).toEqual([102]);
    expect(layout.yFor(102)).toBe((layout.top + layout.bottom) / 2);
    expect(layout.indexAt(330)).toBe(0);
  });

  it("does not repeat date labels on a multi-day range with intraday candles", () => {
    const multiDay = candles.map((candle, i) => ({ ...candle, time: i * 1800 }));
    const layout = chart3dLayout(multiDay, 980, 340);
    const dates = layout.timeIndices.map((i) => new Date(multiDay[i].time * 1000).toDateString());
    expect(layout.intraday).toBe(false);
    expect(new Set(dates).size).toBe(dates.length);
  });
});
