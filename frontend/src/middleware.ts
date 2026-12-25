import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { parseDeviceOverride } from "@/lib/device";

export function middleware(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const override = parseDeviceOverride(request.nextUrl.searchParams.get("device"));
  if (override) {
    requestHeaders.set("x-device-override", override);
  }

  const viewportWidth =
    request.headers.get("sec-ch-viewport-width") || request.headers.get("viewport-width");
  const viewportHeight =
    request.headers.get("sec-ch-viewport-height") || request.headers.get("viewport-height");
  if (viewportWidth) requestHeaders.set("x-viewport-width", viewportWidth);
  if (viewportHeight) requestHeaders.set("x-viewport-height", viewportHeight);

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
