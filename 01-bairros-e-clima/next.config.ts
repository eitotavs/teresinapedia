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
};

export default nextConfig;
