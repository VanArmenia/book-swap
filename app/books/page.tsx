import Link from "next/link";
import { getUser } from "@/lib/session";
import { db } from "@/lib/db";
import { requestSwap } from "@/lib/actions";
import { bookImage, ratingsFor, stars } from "@/lib/ratings";
import { blockedWith } from "@/lib/blocks";
import { releaseStaleSwaps } from "@/lib/swaps";
import type { Prisma } from "@prisma/client";
import { wishlistMatches } from "@/lib/wishlist";
import Pagination from "@/components/pagination";
import BrowseTabs from "@/components/browse-tabs";
import Notice from "@/components/notice";
import BookCover from "@/components/book-cover";

const PAGE_SIZE = 12;
const CONDITIONS = ["New", "Good", "Worn"];

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    condition?: string;
    city?: string;
    page?: string;
    notice?: string;
  }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 100);
  const city = (sp.city ?? "").slice(0, 100);
  const condition = CONDITIONS.includes(sp.condition ?? "")
    ? sp.condition!
    : "";
  const notice = sp.notice;
  const me = (await getUser())?.id;
  await releaseStaleSwaps();
  const hidden = me ? await blockedWith(me) : [];
  const contains = { contains: q, mode: "insensitive" as const };
  const where: Prisma.BookWhereInput = {
    status: "AVAILABLE",
    owner: {
      suspendedAt: null,
      ...(city && { city: { equals: city, mode: "insensitive" as const } }),
    },
    ...(condition && { condition }),
    ...(me && { ownerId: { notIn: [me, ...hidden] } }),
    ...(q && {
      OR: [
        { title: contains },
        { author: contains },
        { owner: { city: contains } },
      ],
    }),
  };
  const total = await db.book.count({ where });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(sp.page ?? "1", 10) || 1), pages);
  const books = await db.book.findMany({
    where,
    include: { owner: { select: { id: true, name: true, city: true } } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });
  const cityRows = await db.profile.groupBy({
    by: ["city"],
    where: {
      suspendedAt: null,
      deletedAt: null,
      books: { some: { status: "AVAILABLE" } },
    },
    orderBy: { city: "asc" },
  });
  const cities = cityRows.map((c) => c.city).filter(Boolean);
  const ratings = await ratingsFor([...new Set(books.map((b) => b.ownerId))]);
  const mine = me
    ? await db.book.findMany({ where: { ownerId: me, status: "AVAILABLE" } })
    : [];
  const matches = me ? (await wishlistMatches(me, hidden, 1)).total : 0;
  const filtered = Boolean(q || condition || city);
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
        <BrowseTabs active="books" />
        <form className="grid gap-2 sm:grid-cols-[1fr_9rem_11rem_auto]">
          <input
            name="q"
            defaultValue={q}
            placeholder="Title, author or city"
            aria-label="Search books"
            className="min-w-0 px-4"
          />
          <select
            name="condition"
            defaultValue={condition}
            aria-label="Condition"
          >
            <option value="">Any condition</option>
            {CONDITIONS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select name="city" defaultValue={city} aria-label="City">
            <option value="">All cities</option>
            {city &&
              !cities.some((c) => c.toLowerCase() === city.toLowerCase()) && (
                <option>{city}</option>
              )}
            {cities.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <button>Search</button>
        </form>
        {matches > 0 && (
          <p className="rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {matches} {matches === 1 ? "book" : "books"} on your wishlist{" "}
            {matches === 1 ? "is" : "are"} available.{" "}
            <Link href="/wishlist" className="font-medium underline">
              See them
            </Link>
          </p>
        )}
        {filtered && (
          <p className="muted">
            {total} {total === 1 ? "book" : "books"} found.{" "}
            <Link href="/books" className="underline">
              Clear filters
            </Link>
          </p>
        )}
      </section>

      {books.length === 0 && (
        <div className="card space-y-2 py-10 text-center">
          <p className="font-serif text-xl">Nothing here yet</p>
          <p className="text-gray-600">
            {filtered
              ? "Try other filters or another search."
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
      <Pagination
        path="/books"
        params={{ q, condition, city }}
        page={page}
        pages={pages}
      />
    </>
  );
}
