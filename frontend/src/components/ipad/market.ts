import type { SortMode, StockQuote } from "@/lib/types";

export const IPAD_SORTS: { id: SortMode; label: string }[] = [
  { id: "movers", label: "Top movers" },
  { id: "gainers", label: "Gainers" },
  { id: "losers", label: "Losers" },
  { id: "active", label: "Most active" },
  { id: "name", label: "A–Z" },
];

export function filterAndSortStocks(
  stocks: StockQuote[],
  query: string,
  sort: SortMode,
): StockQuote[] {
  const rows = [...stocks];
  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? rows.filter(
        (stock) =>
          stock.symbol.toLowerCase().includes(needle) ||
          stock.name.toLowerCase().includes(needle) ||
          stock.sector.toLowerCase().includes(needle),
      )
    : rows;

  switch (sort) {
    case "gainers":
      return filtered.sort((a, b) => b.changePercent - a.changePercent);
    case "losers":
      return filtered.sort((a, b) => a.changePercent - b.changePercent);
    case "active":
      return filtered.sort((a, b) => b.volume - a.volume);
    case "name":
      return filtered.sort((a, b) => a.symbol.localeCompare(b.symbol));
    default:
      return filtered.sort(
        (a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent),
      );
  }
}
