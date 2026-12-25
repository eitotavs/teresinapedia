import type { MetadataRoute } from "next";

const SITE_URL = "https://www.teresinapedia.online";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/infra`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/infra/onibus`, changeFrequency: "monthly", priority: 0.9 },
  ];
}
