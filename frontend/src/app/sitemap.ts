import type { MetadataRoute } from "next";
import { TECHNIQUE_ENCYCLOPEDIA } from "@/lib/encyclopedia";
import { BEGINNER_GUIDES } from "@/lib/guides";
import { getExportedStockCodes } from "@/lib/staticStockLoader";

export const dynamic = "force-static";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://silvercowlab.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/encyclopedia`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE_URL}/guides`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE_URL}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${BASE_URL}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
  ];

  const encyclopediaPages: MetadataRoute.Sitemap = TECHNIQUE_ENCYCLOPEDIA.map(
    (item) => ({
      url: `${BASE_URL}/encyclopedia/${encodeURIComponent(item.id)}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    })
  );

  const guidePages: MetadataRoute.Sitemap = BEGINNER_GUIDES.map((g) => ({
    url: `${BASE_URL}/guides/${encodeURIComponent(g.slug)}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const stockCodes = await getExportedStockCodes();
  const stockPages: MetadataRoute.Sitemap = stockCodes.map((code) => ({
    url: `${BASE_URL}/stock/${code}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.7,
  }));

  return [...staticPages, ...stockPages, ...encyclopediaPages, ...guidePages];
}
