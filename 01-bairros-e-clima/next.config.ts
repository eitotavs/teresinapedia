import type { NextConfig } from "next";

const publicDataFiles = ["./public/data/*.json"];

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/": publicDataFiles,
    "/status": publicDataFiles,
    "/api/ask": publicDataFiles,
    "/api/live-weather": publicDataFiles,
  },
  async rewrites() {
    const bolsoOrigin = (
      process.env.BOLSO_ORIGIN || "https://teresinapedia-bolso.vercel.app"
    ).replace(/\/$/, "");
    const infraOrigin = (
      process.env.INFRA_ORIGIN || "https://teresinapedia-infra.vercel.app"
    ).replace(/\/$/, "");
    const ambienteOrigin = (
      process.env.AMBIENTE_ORIGIN || "https://teresinapedia-ambiente.vercel.app"
    ).replace(/\/$/, "");
    const inflacaoOrigin = (
      process.env.INFLACAO_ORIGIN || "https://teresinapedia-inflacao.vercel.app"
    ).replace(/\/$/, "");

    return [
      { source: "/bolso", destination: `${bolsoOrigin}/bolso` },
      { source: "/bolso/:path*", destination: `${bolsoOrigin}/bolso/:path*` },
      { source: "/infra", destination: `${infraOrigin}/infra` },
      { source: "/infra/:path*", destination: `${infraOrigin}/infra/:path*` },
      { source: "/ambiente", destination: `${ambienteOrigin}/ambiente` },
      { source: "/ambiente/:path*", destination: `${ambienteOrigin}/ambiente/:path*` },
      { source: "/inflacao", destination: `${inflacaoOrigin}/inflacao` },
      { source: "/inflacao/:path*", destination: `${inflacaoOrigin}/inflacao/:path*` },
    ];
  },
};

export default nextConfig;
