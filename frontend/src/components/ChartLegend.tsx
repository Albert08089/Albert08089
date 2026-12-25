import { formatPrice } from "@/lib/format";

export function ChartLegend({ high, low }: { high: number; low: number }) {
  return (
    <aside className="flex shrink-0 flex-row gap-4 rounded-2xl border border-white/10 bg-[#070b14] px-4 py-3 sm:w-48 sm:flex-col sm:justify-center sm:gap-6">
      <div>
        <p className="text-xs leading-5 text-slate-400">Stock high price</p>
        <p className="mt-1 text-lg font-semibold text-white">{formatPrice(high)}</p>
      </div>
      <div>
        <p className="text-xs leading-5 text-slate-400">Stock low price</p>
        <p className="mt-1 text-lg font-semibold text-white">{formatPrice(low)}</p>
      </div>
    </aside>
  );
}
