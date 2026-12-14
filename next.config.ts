import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Aplikace je převážně za přihlášením (dynamické stránky) → klasické vykreslování.
  // Cache Components lze zapnout později pro marketingové stránky.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: { bodySizeLimit: "10mb" },
  },
};

export default nextConfig;
