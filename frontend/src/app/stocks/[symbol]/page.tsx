import { StockDesk } from "@/components/StockDesk";

export default async function StockPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol } = await params;
  return <StockDesk symbol={symbol.toUpperCase()} />;
}
