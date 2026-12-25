import { DeviceOverride } from "@/components/DeviceOverride";
import { DeviceSwitch } from "@/components/DeviceSwitch";
import { IpadStockDesk } from "@/components/ipad";
import { IPhoneStock } from "@/components/iphone/IPhoneStock";
import { PcStockDesk } from "@/components/pc";

export default async function StockPage({
  params,
  searchParams,
}: {
  params: Promise<{ symbol: string }>;
  searchParams: Promise<{ device?: string | string[] }>;
}) {
  const { symbol } = await params;
  const { device } = await searchParams;
  const ticker = symbol.toUpperCase();
  return (
    <DeviceOverride device={device}>
      <DeviceSwitch
        iphone={<IPhoneStock symbol={ticker} />}
        ipad={<IpadStockDesk symbol={ticker} />}
        pc={<PcStockDesk symbol={ticker} />}
      />
    </DeviceOverride>
  );
}
