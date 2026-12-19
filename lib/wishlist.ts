import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

type Wish = { title: string; author: string | null };

// A book matches a wish when its title contains the wished title (and, if given, its author contains the wished author)
export function wishFilter(wishes: Wish[]): Prisma.BookWhereInput[] {
  return wishes.map((w) => ({
    title: { contains: w.title, mode: "insensitive" as const },
    ...(w.author && { author: { contains: w.author, mode: "insensitive" as const } }),
  }));
}

// Available books from other members that match the person's wishlist
export async function wishlistMatches(me: string, hidden: string[], take = 12) {
  const wishes = await db.wishlistItem.findMany({ where: { ownerId: me }, select: { title: true, author: true } });
  if (wishes.length === 0) return { wishes, books: [], total: 0 };
  const where: Prisma.BookWhereInput = {
    status: "AVAILABLE",
    owner: { suspendedAt: null, deletedAt: null },
    ownerId: { notIn: [me, ...hidden] },
    OR: wishFilter(wishes),
  };
  const [books, total] = await Promise.all([
    db.book.findMany({
      where, take, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: { owner: { select: { id: true, name: true, city: true } } },
    }),
    db.book.count({ where }),
  ]);
  return { wishes, books, total };
}

// Does one of my books fit this wish?
export const fits = (w: Wish, b: { title: string; author: string }) =>
  b.title.toLowerCase().includes(w.title.toLowerCase()) && (!w.author || b.author.toLowerCase().includes(w.author.toLowerCase()));
