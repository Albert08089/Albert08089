import { DeviceSwitch } from "@/components/DeviceSwitch";
import { StockDesk } from "@/components/StockDesk";
import { IPhoneStock } from "@/components/iphone/IPhoneStock";
import { PcStockDesk } from "@/components/pc";

export default async function StockPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol } = await params;
  const ticker = symbol.toUpperCase();
  return (
    <DeviceSwitch
      iphone={<IPhoneStock symbol={ticker} />}
      ipad={<StockDesk symbol={ticker} />}
      pc={<PcStockDesk symbol={ticker} />}
    />
  );
}
