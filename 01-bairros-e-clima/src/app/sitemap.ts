import type { MetadataRoute } from "next";
import { PROJECT_01_NAV } from "@/lib/catalog";
import { getSiteUrl } from "@/lib/metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/status",
    PROJECT_01_NAV.href,
    ...PROJECT_01_NAV.modules.map(({ href }) => href),
    "/bolso",
    "/bolso/voos",
    "/bolso/solar",
    "/infra",
    "/infra/onibus",
    "/ambiente",
    "/ambiente/queimadas",
    "/ambiente/40-anos",
    "/inflacao",
  ];
  const siteUrl = getSiteUrl();
  return paths.map((path) => ({ url: new URL(path, siteUrl).href }));
}
