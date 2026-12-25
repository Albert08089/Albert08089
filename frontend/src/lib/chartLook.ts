export const CHART_NAVY = "#04101c";
export const CHART_UP = "#3dff8f";
export const CHART_DOWN = "#ff8c22";
export const CHART_UP_SIDE = "#1aa85a";
export const CHART_DOWN_SIDE = "#c45a10";
export const CHART_UP_TOP = "#9dffc4";
export const CHART_DOWN_TOP = "#ffc078";
export const CHART_UP_WICK = "#86ffb8";
export const CHART_DOWN_WICK = "#ffb45c";
export const CHART_GRID = "rgba(110, 168, 196, 0.16)";
export const CHART_LABEL = "#9eb6cc";

export type GlowBlob = {
  x: number;
  y: number;
  rx: number;
  ry: number;
  color: string;
};

export function glowBlobs(
  candles: { up: boolean; close: number }[],
  xFor: (index: number) => number,
  yFor: (price: number) => number,
  plotWidth: number,
): GlowBlob[] {
  if (candles.length === 0) return [];

  const blobs: GlowBlob[] = [];
  let start = 0;

  const pushRun = (from: number, to: number) => {
    const run = candles.slice(from, to + 1);
    const xs = run.map((_, offset) => xFor(from + offset));
    const ys = run.map((candle) => yFor(candle.close));
    const x = xs.reduce((sum, value) => sum + value, 0) / xs.length;
    const y = ys.reduce((sum, value) => sum + value, 0) / ys.length;
    const span = Math.max(...xs) - Math.min(...xs);
    blobs.push({
      x,
      y,
      rx: Math.max(36, Math.min(plotWidth * 0.28, span * 0.72 + 28)),
      ry: Math.max(28, Math.min(78, 34 + run.length * 2.4)),
      color: candles[from].up ? CHART_UP : CHART_DOWN,
    });
  };

  for (let index = 1; index <= candles.length; index += 1) {
    if (index === candles.length || candles[index].up !== candles[start].up) {
      if (index - start >= 2) pushRun(start, index - 1);
      start = index;
    }
  }

  return blobs;
}
