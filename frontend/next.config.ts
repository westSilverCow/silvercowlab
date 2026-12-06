import type { NextConfig } from "next";

const isStaticTarget =
  process.env.NEXT_PUBLIC_STATIC_MODE === "true" ||
  process.env.CF_PAGES === "1" ||
  process.env.VERCEL === "1";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.0.8", "localhost", "127.0.0.1"],
  devIndicators: false,
  ...(isStaticTarget
    ? {
        output: "export" as const,
        images: { unoptimized: true },
      }
    : {}),
  env: {
    NEXT_PUBLIC_STATIC_MODE:
      process.env.NEXT_PUBLIC_STATIC_MODE ?? (isStaticTarget ? "true" : "false"),
  },
  ...(isStaticTarget && !process.env.BACKEND_INTERNAL_URL
    ? {}
    : {
        async rewrites() {
          const backendUrl =
            process.env.BACKEND_INTERNAL_URL || "http://127.0.0.1:8000";
          return [
            {
              source: "/api/:path*",
              destination: `${backendUrl}/api/:path*`,
            },
          ];
        },
      }),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
