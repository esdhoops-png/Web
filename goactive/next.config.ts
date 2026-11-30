import type { NextConfig } from "next";

// Static export: the site has no server-side needs, so it can be hosted anywhere.
// Set NEXT_PUBLIC_BASE_PATH (e.g. "/Web/goactive") when serving from a sub-path.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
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
