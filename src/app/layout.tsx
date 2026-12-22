import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { APP, siteUrl } from "@/config/app";
import { InstallScript } from "@/components/pwa/install-script";
import { SPLASH, splashUrl } from "@/config/splash";
import { RegisterServiceWorker } from "@/components/pwa/register-sw";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  openGraph: { type: "website", locale: "cs_CZ", siteName: APP.name },
  title: { default: `${APP.name} – ${APP.tagline}`, template: `%s | ${APP.name}` },
  description:
    "Nafoťte, napište pár slov, AI připraví protokol. Vy zkontrolujete, podepíšete a pošlete. Bez papírování večer.",
  applicationName: APP.name,
  appleWebApp: { capable: true, title: APP.name, statusBarStyle: "default", startupImage: SPLASH.map(([w, h, d]) => ({
    url: splashUrl(w, h, d),
    media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${d}) and (orientation: portrait)`,
  })) },
  formatDetection: { telephone: false },
  icons: {
    icon: [{ url: "/icons/icon.svg", type: "image/svg+xml" }, { url: "/icons/icon-192.png", sizes: "192x192" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1f3a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="cs" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <InstallScript />
        {children}
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
