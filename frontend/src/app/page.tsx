import { DeviceSwitch } from "@/components/DeviceSwitch";
import { IpadDashboard } from "@/components/ipad";
import { IPhoneHome } from "@/components/iphone/IPhoneHome";
import { PcDashboard } from "@/components/pc";

export default function Home() {
  return (
    <DeviceSwitch
      iphone={<IPhoneHome />}
      ipad={<IpadDashboard />}
      pc={<PcDashboard />}
    />
  );
}
