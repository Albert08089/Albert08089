"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  readDeviceOverrideFromSearch,
  resolveDeviceClass,
  type DeviceClass,
} from "@/lib/device";

type DeviceContextValue = {
  device: DeviceClass;
};

const DeviceContext = createContext<DeviceContextValue>({ device: "pc" });

function detectClientDevice(fallback: DeviceClass): DeviceClass {
  if (typeof window === "undefined") return fallback;
  return resolveDeviceClass({
    override: readDeviceOverrideFromSearch(window.location.search),
    userAgent: window.navigator.userAgent,
    width: window.innerWidth,
    maxTouchPoints: window.navigator.maxTouchPoints,
  });
}

export function DeviceProvider({
  initialDevice,
  children,
}: {
  initialDevice: DeviceClass;
  children: ReactNode;
}) {
  const [device, setDevice] = useState<DeviceClass>(initialDevice);

  useEffect(() => {
    function sync() {
      const next = detectClientDevice(initialDevice);
      setDevice(next);
      document.documentElement.dataset.device = next;
    }

    sync();
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    return () => {
      window.removeEventListener("resize", sync);
      window.removeEventListener("orientationchange", sync);
    };
  }, [initialDevice]);

  useEffect(() => {
    document.documentElement.dataset.device = device;
  }, [device]);

  const value = useMemo(() => ({ device }), [device]);
  return <DeviceContext.Provider value={value}>{children}</DeviceContext.Provider>;
}

export function useDeviceClass() {
  return useContext(DeviceContext).device;
}
