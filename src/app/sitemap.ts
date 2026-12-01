import type { MetadataRoute } from "next";
import { artists, artworks } from "@/lib/data";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/gallery", "/community", "/exhibitions", "/artists", "/about", "/contact"];
  return [
    ...pages.map((p) => ({ url: `${siteUrl}${p}`, changeFrequency: "weekly" as const, priority: p ? 0.8 : 1 })),
    ...artworks.map((a) => ({ url: `${siteUrl}/artworks/${a.id}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...artists.map((a) => ({ url: `${siteUrl}/artists/${a.id}`, changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}
