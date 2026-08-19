import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Production-ready config — Next.js 15 */
  reactStrictMode: true,

  // Standalone output untuk Docker deployment
  // (Vercel mengabaikan ini secara otomatis)
  output: process.env.DOCKER_BUILD === "true" ? "standalone" : undefined,

  // Allow images from external domains (for savings goal product images)
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        pathname: "/**",
      },
    ],
  },

  // Next.js 15: Server Actions & Turbopack enabled by default
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
};

export default nextConfig;
