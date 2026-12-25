import type { MetadataRoute } from "next";

const SITE_URL = "https://www.teresinapedia.online";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/ambiente`, changeFrequency: "weekly", priority: 1 },
    {
      url: `${SITE_URL}/ambiente/queimadas`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/ambiente/40-anos`,
      changeFrequency: "monthly",
      priority: 0.9,
    },
  ];
}
