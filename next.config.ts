import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "replicate.delivery",
        port: "",
        pathname: "/**",
      },
      // Vous pouvez ajouter d'autres domaines ici si nécessaire
      {
        protocol: "https",
        hostname: "**.replicate.com",
        port: "",
        pathname: "/**",
      },
      // Images Google (avatars utilisateurs)
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        port: "",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
