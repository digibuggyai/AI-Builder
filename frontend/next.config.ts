import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "ai-builder-one-vert.vercel.app" }],
        destination: "https://aipcbuilder.digibuggy.com/:path*",
        permanent: true,
      },
      { source: "/pro", destination: "/beginner", permanent: true },
      { source: "/builds/streaming-pc", destination: "/builds/gaming-pc", permanent: true },
      { source: "/quotation/streaming-pro", destination: "/builds/gaming-pc", permanent: true },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
