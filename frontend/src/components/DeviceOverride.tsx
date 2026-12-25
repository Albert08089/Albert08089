import type { ReactNode } from "react";

import { DeviceProvider } from "@/components/DeviceProvider";
import { parseDeviceOverride } from "@/lib/device";

export function DeviceOverride({
  device,
  children,
}: {
  device?: string | string[];
  children: ReactNode;
}) {
  const override = parseDeviceOverride(Array.isArray(device) ? device[0] : device);
  if (!override) return children;
  return <DeviceProvider initialDevice={override}>{children}</DeviceProvider>;
}
