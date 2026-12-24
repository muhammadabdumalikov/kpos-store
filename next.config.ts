import type { NextConfig } from "next";
import { imageHosts } from "./lib/image-hosts";

const nextConfig: NextConfig = {
  // `next dev` would otherwise write an AGENTS.md of its own into the repo.
  agentRules: false,
  // Produce a minimal self-contained server for Docker (.next/standalone).
  output: "standalone",
  images: {
    // The bucket is part of the path, hence no pathname filter.
    remotePatterns: imageHosts.map((hostname) => ({
      protocol: "https" as const,
      hostname,
    })),
  },
};

export default nextConfig;
