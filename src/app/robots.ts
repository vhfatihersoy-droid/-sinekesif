import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin", "/giris", "/kayit", "/listelerim"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
