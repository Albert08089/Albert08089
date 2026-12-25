import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { headers } from "next/headers";

import { DeviceProvider } from "@/components/DeviceProvider";
import { DonationAlert } from "@/components/DonationAlert";
import { TipButton } from "@/components/TipButton";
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

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headerStore = await headers();
  const initialDevice = resolveDeviceClass({
    userAgent: headerStore.get("user-agent"),
  });

  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <DeviceProvider initialDevice={initialDevice}>
          {children}
          <TipButton />
          <DonationAlert />
        </DeviceProvider>
      </body>
    </html>
  );
}
