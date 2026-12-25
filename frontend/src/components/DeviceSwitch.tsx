"use client";

import type { ReactNode } from "react";

import { useDeviceClass } from "@/components/DeviceProvider";

type DeviceSwitchProps = {
  iphone: ReactNode;
  ipad: ReactNode;
  pc: ReactNode;
};

export function DeviceSwitch({ iphone, ipad, pc }: DeviceSwitchProps) {
  const device = useDeviceClass();
  if (device === "iphone") return iphone;
  if (device === "ipad") return ipad;
  return pc;
}
