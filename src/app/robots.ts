import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/account", "/my-artworks", "/my-collection"] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
