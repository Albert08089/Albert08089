import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { headers } from "next/headers";

import { DeviceProvider } from "@/components/DeviceProvider";
import { resolveDeviceClass } from "@/lib/device";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "modern trades · Information is power.",
  description:
    "modern trades tracks top AI and tech stocks with live charts and headlines. Information is power.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#070b14",
};

function parsePositiveInt(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headerStore = await headers();
  const initialDevice = resolveDeviceClass({
    userAgent: headerStore.get("user-agent"),
    width: parsePositiveInt(
      headerStore.get("sec-ch-viewport-width") || headerStore.get("viewport-width"),
    ),
  });

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=window.matchMedia("(orientation: portrait)").matches||window.innerHeight>=window.innerWidth;document.documentElement.dataset.ipadOrientation=p?"portrait":"landscape";}catch(e){}})();`,
          }}
        />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <DeviceProvider initialDevice={initialDevice}>{children}</DeviceProvider>
      </body>
    </html>
  );
}
