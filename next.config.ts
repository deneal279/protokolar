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
  // Písma pro PDF musí být součástí nasazení na Vercelu
  outputFileTracingIncludes: {
    "/**": ["./src/lib/pdf/fonts/**"],
  },
  serverExternalPackages: ["@react-pdf/renderer"],
  experimental: {
    serverActions: { bodySizeLimit: "10mb" },
  },
};

export default nextConfig;
