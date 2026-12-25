"use client";

import type { ReactNode } from "react";

import { useDeviceClass } from "@/components/DeviceProvider";
import type { DeviceClass } from "@/lib/device";

type DeviceSwitchProps = {
  iphone: ReactNode;
  ipad: ReactNode;
  pc: ReactNode;
};

export function DeviceSwitch({ iphone, ipad, pc }: DeviceSwitchProps) {
  const device = useDeviceClass();
  const view: Record<DeviceClass, ReactNode> = { iphone, ipad, pc };
  return <>{view[device]}</>;
}
