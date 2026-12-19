import Link from "next/link";
import { getUser } from "@/lib/session";
import { db } from "@/lib/db";
import { requestSwap } from "@/lib/actions";
import { bookImage, ratingsFor, stars } from "@/lib/ratings";
import { blockedWith } from "@/lib/blocks";
import { releaseStaleSwaps } from "@/lib/swaps";
import Notice from "@/components/notice";
import BookCover from "@/components/book-cover";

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
      owner: { suspendedAt: null },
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
      <section className="space-y-4">
        <div className="space-y-2">
          <h1 className="page-title">Browse books</h1>
          <p className="text-gray-600">
            Find something to read, then offer one of your own in return.
          </p>
        </div>
        <form className="flex gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder="Title, author or city"
            aria-label="Search books"
            className="flex-1 min-w-0 px-4"
          />
          <button>Search</button>
        </form>
        {q && (
          <p className="muted">
            {books.length} {books.length === 1 ? "book" : "books"} for “{q}”.{" "}
            <Link href="/books" className="underline">
              Clear search
            </Link>
          </p>
        )}
      </section>

      {books.length === 0 && (
        <div className="card space-y-2 py-10 text-center">
          <p className="font-serif text-xl">Nothing here yet</p>
          <p className="text-gray-600">
            {q
              ? "Try another title, author or city."
              : "No books are listed right now. Be the first!"}
          </p>
          {me && (
            <Link href="/my-books" className="btn">
              Add a book
            </Link>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {books.map((b) => (
          <article key={b.id} className="card flex flex-col gap-4">
            <div className="flex gap-4">
              <BookCover
                title={b.title}
                src={bookImage(b)}
                className="h-36 w-24"
              />
              <div className="min-w-0 space-y-1.5">
                <h2 className="font-serif text-lg leading-snug">{b.title}</h2>
                <p className="text-sm text-gray-600">{b.author}</p>
                <span className="badge border border-gray-200 bg-white text-gray-700">
                  {b.condition}
                </span>
                <p className="text-sm">
                  <Link
                    href={`/users/${b.owner.id}`}
                    className="font-medium underline"
                  >
                    {b.owner.name}
                  </Link>
                  <span className="text-gray-500"> · {b.owner.city}</span>
                </p>
                <p className="text-sm text-gray-500">
                  {stars(ratings.get(b.ownerId))}
                </p>
              </div>
            </div>
            {mine.length > 0 ? (
              <form
                action={requestSwap}
                className="mt-auto flex flex-col gap-2 sm:flex-row"
              >
                <input type="hidden" name="requestedId" value={b.id} />
                <select
                  name="offeredId"
                  aria-label="Book to offer"
                  className="min-w-0 flex-1"
                >
                  {mine.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
                <button>Offer swap</button>
              </form>
            ) : (
              <p className="mt-auto text-sm text-gray-500">
                {me ? (
                  <>
                    Add a book to your shelf to offer a swap.{" "}
                    <Link href="/my-books" className="underline">
                      Add a book
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/login" className="underline">
                      Log in
                    </Link>{" "}
                    to offer a swap.
                  </>
                )}
              </p>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
