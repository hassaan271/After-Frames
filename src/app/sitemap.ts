import type { MetadataRoute } from "next";
import { siteConfig } from "@config";
import { getPublishedPortfolio } from "@/lib/portfolio/queries";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url.replace(/\/$/, "");
  const pages = ["", "/services", "/portfolio", "/about", "/contact", ...siteConfig.services.map((s) => `/services/${s.key}`)];
  const items = await getPublishedPortfolio();
  return [
    ...pages.map((p) => ({ url: `${base}${p}` })),
    ...items.map((i) => ({ url: `${base}/portfolio/${i.slug}` })),
  ];
}
