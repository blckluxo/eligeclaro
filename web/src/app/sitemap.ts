import type { MetadataRoute } from "next";
import { listInstituciones } from "@/lib/sies-store";

function getSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/carreras`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/instituciones`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/comparar`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/informes`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/datos`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
  ];

  const iesRoutes: MetadataRoute.Sitemap = listInstituciones().map((ies) => ({
    url: `${siteUrl}/institucion/${ies.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...iesRoutes];
}
