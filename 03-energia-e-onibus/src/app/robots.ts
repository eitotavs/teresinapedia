import type { MetadataRoute } from "next";

const SITE_URL = "https://www.teresinapedia.online";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/infra/sitemap.xml`,
  };
}
