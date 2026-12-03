import type { NextConfig } from "next";
import { API_BASE_URL } from "./src/lib/api-config";

const apiUrl = new URL(API_BASE_URL);
const nextConfig: NextConfig = {
  output: "export",
  allowedDevOrigins: ["thedesirelounge.localhost"],
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "api.thedesirelounge.com" },
      {
        protocol: apiUrl.protocol === "http:" ? "http" : "https",
        hostname: apiUrl.hostname,
        pathname: "/**",
      },

    ],
  },
};

export default nextConfig;