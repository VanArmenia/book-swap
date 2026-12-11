import Link from "next/link";
import { getUser } from "@/lib/session";
import { db } from "@/lib/db";
import { requestSwap } from "@/lib/actions";
import { bookImage, ratingsFor, stars } from "@/lib/ratings";
import { blockedWith } from "@/lib/blocks";
import { releaseStaleSwaps } from "@/lib/swaps";
import Notice from "@/components/notice";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; notice?: string }>;
}) {
  const { q = "", notice } = await searchParams;
  const me = (await getUser())?.id;
  await releaseStaleSwaps();
  const hidden = me ? await blockedWith(me) : [];
  const contains = { contains: q, mode: "insensitive" as const };
  const books = await db.book.findMany({
    where: {
      status: "AVAILABLE",
      ...(me && { ownerId: { notIn: [me, ...hidden] } }),
      OR: [
        { title: contains },
        { author: contains },
        { owner: { city: contains } },
      ],
    },
    include: { owner: { select: { id: true, name: true, city: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const ratings = await ratingsFor([...new Set(books.map((b) => b.ownerId))]);
  const mine = me
    ? await db.book.findMany({ where: { ownerId: me, status: "AVAILABLE" } })
    : [];
  return (
    <>
      <Notice code={notice} />
      <h1 className="text-2xl font-bold">Browse books</h1>
      <form className="flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Title, author or city"
          className="flex-1"
        />
        <button>Search</button>
      </form>
      {books.length === 0 && <p>No books found.</p>}
      {books.map((b) => {
        const img = bookImage(b);
        return (
          <div key={b.id} className="card">
            <div className="flex gap-3">
              {img && <img src={img} alt="" className="h-28 w-auto rounded" />}
              <div className="space-y-1">
                <h2 className="font-semibold">
                  {b.title} · {b.author}
                </h2>
                <p>
                  {b.condition} ·{" "}
                  <Link href={`/users/${b.owner.id}`} className="underline">
                    {b.owner.name}
                  </Link>
                  , {b.owner.city}
                </p>
                <p className="text-sm text-gray-600">
                  {stars(ratings.get(b.ownerId))}
                </p>
              </div>
            </div>
            {mine.length > 0 ? (
              <form action={requestSwap} className="flex flex-wrap gap-2">
                <input type="hidden" name="requestedId" value={b.id} />
                <select name="offeredId">
                  {mine.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
                <button>Offer swap</button>
              </form>
            ) : (
              <p className="text-gray-500">
                {me ? "Add a book to offer a swap." : "Log in to swap."}
              </p>
            )}
          </div>
        );
      })}
    </>
  );
}
