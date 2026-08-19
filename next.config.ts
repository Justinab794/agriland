import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root explicitly: an unrelated package.json in the
  // user's home directory (a parent folder) would otherwise make Turbopack
  // guess the wrong root.
  turbopack: {
    root: path.resolve(import.meta.dirname),
  },
};

export default nextConfig;
