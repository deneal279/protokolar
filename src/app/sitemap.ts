import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/app";
import { TEMPLATE_SLUGS } from "@/templates/registry";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const pages = ["", "/cenik", "/aplikace", ...TEMPLATE_SLUGS.map((s) => `/obory/${s}`), "/registrace", "/obchodni-podminky", "/ochrana-osobnich-udaju"];
  return pages.map((p) => ({
    url: `${base}${p}`,
    changeFrequency: "monthly",
    priority: p === "" ? 1 : p.startsWith("/obory") || p === "/cenik" || p === "/aplikace" ? 0.8 : 0.4,
  }));
}
