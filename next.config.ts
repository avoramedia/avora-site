import type { NextConfig } from "next";

// Static export: the live site is one page, so it builds to plain files in ./out
// that Cloudflare serves for free (no Vercel functions, no bandwidth cap).
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
