import { Dashboard } from "@/components/Dashboard";
import { DeviceSwitch } from "@/components/DeviceSwitch";
import { IPhoneHome } from "@/components/iphone/IPhoneHome";

export default function Home() {
  return (
    <DeviceSwitch iphone={<IPhoneHome />} ipad={<Dashboard />} pc={<Dashboard />} />
  );
}
