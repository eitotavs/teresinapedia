import type { NextConfig } from "next";

const publicDataFiles = ["./public/data/*.json"];

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/": publicDataFiles,
    "/api/ask": publicDataFiles,
    "/api/live-weather": publicDataFiles,
  },
  async rewrites() {
    const bolsoOrigin = (
      process.env.BOLSO_ORIGIN || "https://teresinapedia-bolso.vercel.app"
    ).replace(/\/$/, "");
    const inflacaoOrigin = (
      process.env.INFLACAO_ORIGIN || "https://teresinapedia-inflacao.vercel.app"
    ).replace(/\/$/, "");

    return [
      { source: "/bolso", destination: `${bolsoOrigin}/bolso` },
      { source: "/bolso/:path*", destination: `${bolsoOrigin}/bolso/:path*` },
      { source: "/inflacao", destination: `${inflacaoOrigin}/inflacao` },
      { source: "/inflacao/:path*", destination: `${inflacaoOrigin}/inflacao/:path*` },
    ];
  },
};

export default nextConfig;
