import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// Lets search engines find every available book
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const books = await db.book.findMany({
    where: { status: "AVAILABLE", owner: { suspendedAt: null, deletedAt: null } },
    select: { id: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 5000,
  });
  return [
    ...["", "/books", "/wishlist", "/privacy", "/terms"].map((p) => ({ url: `${base}${p}` })),
    ...books.map((b) => ({ url: `${base}/books/${b.id}`, lastModified: b.createdAt })),
  ];
}
