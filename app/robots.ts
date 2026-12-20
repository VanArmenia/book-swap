import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin/", "/swaps", "/profile", "/my-books", "/blocked", "/suspended"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
