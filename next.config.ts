import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  async rewrites() {
    return ["/app", "/b/:id", "/r/:code", "/route", "/p/:id"].map((source) => ({
      source,
      destination: "/",
    }));
  },
  serverExternalPackages: ["better-sqlite3", "argon2", "sharp"],
};

export default nextConfig;
