import path from 'path';
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  typescript: {
    // Production builds only need the app sources; stories live under stories/
    // and are type-checked by Storybook/Chromatic instead.
    tsconfigPath: "tsconfig.build.json",
  },
  experimental: {
    // Let Vercel's build cache restore incremental Turbopack graph data
    // between deployments instead of recompiling every module from scratch.
    turbopackFileSystemCacheForBuild: true,
  },
  // Optimización de imágenes — permitir dominios externos si los hubiera
  images: {
    remotePatterns: [],
  },
  // Headers de cache equivalentes al vercel.json anterior
  async headers() {
    return [
      {
        source: "/assets/images/(.*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/assets/audios/(.*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/assets/favicons/(.*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/data/(.*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=300" }],
      },
    ];
  },
};

export default nextConfig;
