import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Payment screenshots (up to 3 MB) are sent through a server action.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  poweredByHeader: false,
};

export default nextConfig;
