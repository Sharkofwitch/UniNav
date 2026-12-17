import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  async rewrites() {
    return ["/b/:id", "/r/:code", "/route", "/p/:id"].map((source) => ({
      source,
      destination: "/app",
    }));
  },
  serverExternalPackages: ["better-sqlite3", "argon2", "sharp"],
};

export default nextConfig;
