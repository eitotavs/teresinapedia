import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/infra",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
