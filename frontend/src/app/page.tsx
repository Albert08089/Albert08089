import { Dashboard } from "@/components/Dashboard";
import { DeviceSwitch } from "@/components/DeviceSwitch";
import { IPhoneHome } from "@/components/iphone/IPhoneHome";
import { PcDashboard } from "@/components/pc";

export default function Home() {
  return (
    <DeviceSwitch
      iphone={<IPhoneHome />}
      ipad={<Dashboard />}
      pc={<PcDashboard />}
    />
  );
}
