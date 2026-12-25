export type DeviceClass = "iphone" | "ipad" | "pc";

export const DEVICE_CLASSES: DeviceClass[] = ["iphone", "ipad", "pc"];

export const IPHONE_MAX_WIDTH = 767;
export const IPAD_MAX_WIDTH = 1023;

export function parseDeviceOverride(value: string | null | undefined): DeviceClass | null {
  if (value === "iphone" || value === "ipad" || value === "pc") return value;
  return null;
}

export function deviceClassFromUserAgent(userAgent: string): DeviceClass | null {
  const ua = userAgent.toLowerCase();
  if (!ua) return null;
  if (/iphone|ipod/.test(ua)) return "iphone";
  if (/ipad/.test(ua)) return "ipad";
  if (/android/.test(ua) && /mobile/.test(ua)) return "iphone";
  if (/android/.test(ua)) return "ipad";
  if (/mobile/.test(ua)) return "iphone";
  return null;
}

export function deviceClassFromViewport(width: number): DeviceClass {
  if (width <= IPHONE_MAX_WIDTH) return "iphone";
  if (width <= IPAD_MAX_WIDTH) return "ipad";
  return "pc";
}

export function isIPadOsDesktopUa(userAgent: string, maxTouchPoints = 0) {
  return /macintosh/i.test(userAgent) && maxTouchPoints > 1;
}

export function resolveDeviceClass(input: {
  override?: string | null;
  userAgent?: string | null;
  width?: number | null;
  maxTouchPoints?: number | null;
}): DeviceClass {
  const override = parseDeviceOverride(input.override ?? null);
  if (override) return override;

  const userAgent = input.userAgent ?? "";
  const maxTouchPoints = input.maxTouchPoints ?? 0;

  if (isIPadOsDesktopUa(userAgent, maxTouchPoints)) return "ipad";

  const fromUa = deviceClassFromUserAgent(userAgent);
  if (fromUa) return fromUa;

  if (input.width != null && Number.isFinite(input.width)) {
    return deviceClassFromViewport(input.width);
  }

  return "pc";
}

export function readDeviceOverrideFromSearch(search: string): DeviceClass | null {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  return parseDeviceOverride(params.get("device"));
}
