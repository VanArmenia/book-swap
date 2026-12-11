import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

// An accepted swap that nobody finishes is cancelled after this many days
export const ACCEPTED_SWAP_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

export const autoCancelDate = (s: { acceptedAt: Date | null; createdAt: Date }) =>
  new Date((s.acceptedAt ?? s.createdAt).getTime() + ACCEPTED_SWAP_DAYS * DAY);

// Cancels a pending or accepted swap and frees its books. Returns true if it changed anything.
export async function cancelOpenSwap(tx: Prisma.TransactionClient, id: string) {
  const s = await tx.swapRequest.findUnique({ where: { id }, select: { offeredId: true, requestedId: true } });
  if (!s) return false;
  const accepted = await tx.swapRequest.updateMany({ where: { id, status: "ACCEPTED" }, data: { status: "CANCELLED" } });
  if (accepted.count) {
    await tx.book.updateMany({ where: { id: { in: [s.offeredId, s.requestedId] }, status: "RESERVED" }, data: { status: "AVAILABLE" } });
    return true;
  }
  const pending = await tx.swapRequest.updateMany({ where: { id, status: "PENDING" }, data: { status: "CANCELLED" } });
  return pending.count > 0;
}

// There is no background job, so stale accepted swaps are released whenever someone opens Browse or Swaps.
export async function releaseStaleSwaps() {
  try {
    const cutoff = new Date(Date.now() - ACCEPTED_SWAP_DAYS * DAY);
    const stale = await db.swapRequest.findMany({
      where: { status: "ACCEPTED", OR: [{ acceptedAt: { lt: cutoff } }, { acceptedAt: null, createdAt: { lt: cutoff } }] },
      select: { id: true },
      take: 50,
    });
    if (!stale.length) return;
    await db.$transaction(async (tx) => {
      for (const s of stale) await cancelOpenSwap(tx, s.id);
    });
  } catch (e) {
    console.error("releaseStaleSwaps failed", e);
  }
}
