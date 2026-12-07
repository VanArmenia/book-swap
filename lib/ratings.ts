import { db } from "@/lib/db";

export async function ratingsFor(userIds: string[]) {
  const rows = await db.rating.groupBy({ by: ["rateeId"], where: { rateeId: { in: userIds } }, _avg: { score: true }, _count: { _all: true } });
  return new Map(rows.map((r) => [r.rateeId, { avg: r._avg.score ?? 0, count: r._count._all }]));
}

export function stars(r?: { avg: number; count: number }) {
  return r && r.count ? `★ ${r.avg.toFixed(1)} (${r.count})` : "No ratings yet";
}

export function bookImage(b: { id: string; hasPhoto: boolean; coverUrl: string | null }) {
  return b.hasPhoto ? `/api/books/${b.id}/photo` : b.coverUrl;
}
