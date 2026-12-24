import type { MetadataRoute } from "next";
import { PROJECT_01_NAV } from "@/lib/catalog";
import { getSiteUrl } from "@/lib/metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    PROJECT_01_NAV.href,
    ...PROJECT_01_NAV.modules.map(({ href }) => href),
    "/bolso",
    "/bolso/voos",
    "/bolso/solar",
    "/inflacao",
  ];
  const siteUrl = getSiteUrl();
  return paths.map((path) => ({ url: new URL(path, siteUrl).href }));
}
