import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents is intentionally off: with it enabled, `dynamicParams`
  // cannot be set, and unknown course slugs would render the 404 page with
  // a 200 status. With it off, /courses/[unknown] returns a real 404.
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
