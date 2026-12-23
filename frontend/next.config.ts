import type { NextConfig } from "next";

// Dibaca saat build: kalau nilainya berubah, build ulang.
const apiUrl = process.env.API_URL || "http://127.0.0.1:4000";

const nextConfig: NextConfig = {
  rewrites: async () => [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }],
  turbopack: {
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
