import type { NextConfig } from "next";
import { profile } from "./src/content/profile";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      // One clean URL for the CV; the owner only edits the Google Doc.
      { source: profile.cv, destination: profile.cvPdf, permanent: false },
      // The production deployment's vercel.app address points at the real domain, so there is no duplicate content.
      {
        source: "/:path*",
        has: [{ type: "host", value: "bilal-minhas.vercel.app" }],
        destination: `${profile.siteUrl}/:path*`,
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
