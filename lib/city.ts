import { db } from "@/lib/db";

// Tidy a typed city so "bonn", "  BONN " and "Bonn" end up the same.
// Mixed-case input such as "McAllen" is left alone.
export function normalizeCity(input: string) {
  const t = input.trim().replace(/\s+/g, " ");
  if (t !== t.toLowerCase() && t !== t.toUpperCase()) return t;
  return t
    .toLowerCase()
    .replace(
      /(^|[\s-])(\p{L})/gu,
      (_, sep: string, ch: string) => sep + ch.toUpperCase(),
    );
}

// Unique cities (ignoring case) of active members; optionally only those with books available
export async function knownCities(onlyWithBooks = false) {
  const rows = await db.profile.groupBy({
    by: ["city"],
    where: {
      suspendedAt: null,
      deletedAt: null,
      city: { not: "" },
      ...(onlyWithBooks && { books: { some: { status: "AVAILABLE" } } }),
    },
    orderBy: { city: "asc" },
  });
  const seen = new Map<string, string>();
  for (const r of rows)
    if (!seen.has(r.city.toLowerCase())) seen.set(r.city.toLowerCase(), r.city);
  return [...seen.values()].slice(0, 300);
}
