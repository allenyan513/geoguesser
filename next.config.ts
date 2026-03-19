import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "images.mapillary.com" },
      { protocol: "https", hostname: "scontent.mapillary.com" },
    ],
  },
};

export default nextConfig;
