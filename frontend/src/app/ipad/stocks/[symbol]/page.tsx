import { IpadStockDesk } from "@/components/ipad";

export default async function IpadStockPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol } = await params;
  return <IpadStockDesk symbol={symbol.toUpperCase()} deskPathPrefix="/ipad/stocks" />;
}
