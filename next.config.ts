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
        // Základní bezpečnostní hlavičky pro všechny stránky
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://checkout.stripe.com https://billing.stripe.com; object-src 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Fotoaparát a mikrofon (diktování) jen pro naši aplikaci
          { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=(), usb=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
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
