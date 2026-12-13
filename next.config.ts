import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // mammoth pulls in optional node deps it never uses in our path; keep it server-only.
  serverExternalPackages: ["mammoth"],
};

export default nextConfig;
