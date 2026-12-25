import { DeviceOverride } from "@/components/DeviceOverride";
import { DeviceSwitch } from "@/components/DeviceSwitch";
import { IpadDashboard } from "@/components/ipad";
import { IPhoneHome } from "@/components/iphone/IPhoneHome";
import { PcDashboard } from "@/components/pc";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ device?: string | string[] }>;
}) {
  const { device } = await searchParams;
  return (
    <DeviceOverride device={device}>
      <DeviceSwitch
        iphone={<IPhoneHome />}
        ipad={<IpadDashboard />}
        pc={<PcDashboard />}
      />
    </DeviceOverride>
  );
}
