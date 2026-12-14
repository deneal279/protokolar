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
  // Service worker se musí vždy načíst čerstvý (aktualizace aplikace)
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  experimental: {
    serverActions: { bodySizeLimit: "10mb" },
  },
};

export default nextConfig;
