import type { Metadata } from "next";

const productionUrl = "https://www.teresinapedia.online";
export const shareImage = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Teresinapédia, atlas cívico de Teresina, com o mapa dos bairros",
};

export function getSiteUrl(): URL {
  const previewUrl =
    process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : undefined;

  for (const candidate of [process.env.SITE_URL, previewUrl]) {
    if (!candidate) continue;
    try {
      const url = new URL(candidate);
      if (
        ["https:", "http:"].includes(url.protocol) &&
        !url.username &&
        !url.password
      ) {
        return new URL(url.hostname === "teresinapedia.online" ? productionUrl : url.origin);
      }
    } catch {
      // Uma URL inválida não deve bloquear o build.
    }
  }

  return new URL(productionUrl);
}

export function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: "Teresinapédia",
      title,
      description,
      url: path,
      images: [shareImage],
    },
    twitter: { card: "summary_large_image" },
  };
}
