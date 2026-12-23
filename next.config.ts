import type { NextConfig } from "next";

const securite = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  // Le micro est nécessaire pour la dictée.
  { key: "Permissions-Policy", value: "microphone=(self), camera=(self), geolocation=()" },
];

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securite }];
  },
};

export default config;
