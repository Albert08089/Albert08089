import { DeviceSwitch } from "@/components/DeviceSwitch";
import { IpadStockDesk } from "@/components/ipad";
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
      ipad={<IpadStockDesk symbol={ticker} />}
      pc={<PcStockDesk symbol={ticker} />}
    />
  );
}
