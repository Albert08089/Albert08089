import type { NextConfig } from "next";

const backendUrl = process.env.BACKEND_URL || "http://127.0.0.1:8080";

const nextConfig: NextConfig = {
  images: {
    // Vercel Services routes /_next/image to the Next app, which does not
    // serve the image optimizer, so the header logo 404s unless images are unoptimized.
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
      {
        source: "/health",
        destination: `${backendUrl}/health`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Accept-CH",
            value: "Sec-CH-Viewport-Width, Sec-CH-Viewport-Height, Viewport-Width",
          },
          {
            key: "Critical-CH",
            value: "Sec-CH-Viewport-Width, Sec-CH-Viewport-Height",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
