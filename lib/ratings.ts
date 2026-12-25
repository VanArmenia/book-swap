import { db } from "@/lib/db";
import type { T } from "@/lib/i18n/translate";

export async function ratingsFor(userIds: string[]) {
  const rows = await db.rating.groupBy({
    by: ["rateeId"],
    where: { rateeId: { in: userIds } },
    _avg: { score: true },
    _count: { _all: true },
  });
  return new Map(
    rows.map((r) => [
      r.rateeId,
      { avg: r._avg.score ?? 0, count: r._count._all },
    ]),
  );
}

// Completed swaps per member (as requester or as owner)
export async function swapCounts(userIds: string[]) {
  const rows = await db.swapRequest.findMany({
    where: {
      status: "COMPLETED",
      OR: [
        { requesterId: { in: userIds } },
        { requested: { ownerId: { in: userIds } } },
      ],
    },
    select: { requesterId: true, requested: { select: { ownerId: true } } },
  });
  const counts = new Map<string, number>();
  for (const r of rows)
    for (const id of [r.requesterId, r.requested.ownerId])
      if (userIds.includes(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
}

export const swapsText = (t: T, n = 0) => t("swaps.count", { count: n });

export const memberSince = (d: Date, locale = "en") =>
  d.toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

export function stars(r: { avg: number; count: number } | undefined, t: T) {
  return r && r.count ? `★ ${r.avg.toFixed(1)} (${r.count})` : t("rating.none");
}

export function bookImage(b: {
  id: string;
  hasPhoto: boolean;
  coverUrl: string | null;
}) {
  return b.hasPhoto ? `/api/books/${b.id}/photo` : b.coverUrl;
}
