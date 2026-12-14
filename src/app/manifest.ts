import type { MetadataRoute } from "next";
import { APP } from "@/config/app";

/** Instalace na plochu telefonu (PWA). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app",
    name: APP.name,
    short_name: APP.name.replace(/\.cz$/, ""),
    description: APP.tagline,
    lang: "cs",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f8fb",
    theme_color: "#0b1f3a",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Nový protokol", url: "/app/novy", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Archiv", url: "/app/archiv", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
