import Link from "next/link";
import { getUser } from "@/lib/session";
import { db } from "@/lib/db";
import {
  bookImage,
  ratingsFor,
  stars,
  swapCounts,
  swapsText,
} from "@/lib/ratings";
import { knownCities } from "@/lib/city";
import { CONDITIONS, GENRES, LANGUAGES, oneOf } from "@/lib/book-meta";
import OfferForm from "@/components/offer-form";
import { blockedWith } from "@/lib/blocks";
import { releaseStaleSwaps } from "@/lib/swaps";
import type { Prisma } from "@prisma/client";
import { wishlistMatches } from "@/lib/wishlist";
import Pagination from "@/components/pagination";
import BrowseTabs from "@/components/browse-tabs";
import Notice from "@/components/notice";
import BookCover from "@/components/book-cover";

const PAGE_SIZE = 12;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    condition?: string;
    city?: string;
    language?: string;
    genre?: string;
    sort?: string;
    page?: string;
    notice?: string;
  }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 100);
  const city = (sp.city ?? "").slice(0, 100);
  const condition = oneOf(CONDITIONS, sp.condition);
  const language = oneOf(LANGUAGES, sp.language);
  const genre = oneOf(GENRES, sp.genre);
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
    ...(language && { language }),
    ...(genre && { genre }),
    ...(me && { ownerId: { notIn: [me, ...hidden] } }),
    ...(q && {
      OR: [
        { title: contains },
        { author: contains },
        { owner: { city: contains } },
      ],
    }),
  };
  const myCity = me
    ? (
        await db.profile.findUnique({
          where: { id: me },
          select: { city: true },
        })
      )?.city || ""
    : "";
  const nearbySort = Boolean(myCity) && !city && sp.sort !== "newest";
  const sameCity = { equals: myCity, mode: "insensitive" as const };
  const include = { owner: { select: { id: true, name: true, city: true } } };
  const order = [{ createdAt: "desc" as const }, { id: "desc" as const }];
  const total = await db.book.count({ where });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(sp.page ?? "1", 10) || 1), pages);
  const skip = (page - 1) * PAGE_SIZE;
  let books;
  if (nearbySort) {
    // Books from my own city first, then everyone else; paging runs across both lists
    const near: Prisma.BookWhereInput = {
      ...where,
      owner: { ...(where.owner as object), city: sameCity },
    };
    const far: Prisma.BookWhereInput = {
      AND: [where, { NOT: { owner: { city: sameCity } } }],
    };
    const nearTotal = await db.book.count({ where: near });
    const nearTake = Math.max(0, Math.min(PAGE_SIZE, nearTotal - skip));
    const nearRows = nearTake
      ? await db.book.findMany({
          where: near,
          include,
          orderBy: order,
          skip,
          take: nearTake,
        })
      : [];
    const farRows =
      nearRows.length < PAGE_SIZE
        ? await db.book.findMany({
            where: far,
            include,
            orderBy: order,
            skip: Math.max(0, skip - nearTotal),
            take: PAGE_SIZE - nearRows.length,
          })
        : [];
    books = [...nearRows, ...farRows];
  } else {
    books = await db.book.findMany({
      where,
      include,
      orderBy: order,
      skip,
      take: PAGE_SIZE,
    });
  }
  const cities = await knownCities(true);
  const swaps = await swapCounts([...new Set(books.map((b) => b.ownerId))]);
  const ratings = await ratingsFor([...new Set(books.map((b) => b.ownerId))]);
  const mine = me
    ? await db.book.findMany({ where: { ownerId: me, status: "AVAILABLE" } })
    : [];
  const matches = me ? (await wishlistMatches(me, hidden, 1)).total : 0;
  const filtered = Boolean(q || condition || city || language || genre);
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
        <form className="space-y-2">
          <div className="flex gap-2">
            <input
              name="q"
              defaultValue={q}
              placeholder="Title, author or city"
              aria-label="Search books"
              className="min-w-0 flex-1 px-4"
            />
            <button>Search</button>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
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
            <select
              name="language"
              defaultValue={language}
              aria-label="Language"
            >
              <option value="">Any language</option>
              {LANGUAGES.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
            <select name="genre" defaultValue={genre} aria-label="Genre">
              <option value="">Any genre</option>
              {GENRES.map((g) => (
                <option key={g}>{g}</option>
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
            {myCity && !city && (
              <select
                name="sort"
                defaultValue={nearbySort ? "nearby" : "newest"}
                aria-label="Sort"
              >
                <option value="nearby">Nearby first</option>
                <option value="newest">Newest first</option>
              </select>
            )}
          </div>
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
              <Link href={`/books/${b.id}`} className="shrink-0">
                <BookCover
                  title={b.title}
                  src={bookImage(b)}
                  className="h-36 w-24"
                />
              </Link>
              <div className="min-w-0 space-y-1.5">
                <h2 className="font-serif text-lg leading-snug">
                  <Link href={`/books/${b.id}`} className="hover:underline">
                    {b.title}
                  </Link>
                </h2>
                <p className="text-sm text-gray-600">{b.author}</p>
                <div className="flex flex-wrap gap-1.5">
                  <span className="badge border border-gray-200 bg-white text-gray-700">
                    {b.condition}
                  </span>
                  {b.language && (
                    <span className="badge border border-gray-200 bg-white text-gray-700">
                      {b.language}
                    </span>
                  )}
                </div>
                {b.genre && <p className="text-xs text-gray-500">{b.genre}</p>}
                <p className="text-sm">
                  <Link
                    href={`/users/${b.owner.id}`}
                    className="font-medium underline"
                  >
                    {b.owner.name}
                  </Link>
                  <span className="text-gray-500"> · {b.owner.city}</span>
                </p>
                {myCity &&
                  b.owner.city.toLowerCase() === myCity.toLowerCase() && (
                    <span className="badge bg-emerald-100 text-emerald-800">
                      In your city
                    </span>
                  )}
                <p className="text-sm text-gray-500">
                  {stars(ratings.get(b.ownerId))} ·{" "}
                  {swapsText(swaps.get(b.ownerId))}
                </p>
              </div>
            </div>
            <div className="mt-auto">
              <OfferForm bookId={b.id} signedIn={Boolean(me)} mine={mine} />
            </div>
          </article>
        ))}
      </div>
      <Pagination
        path="/books"
        params={{
          q,
          condition,
          city,
          language,
          genre,
          sort: sp.sort === "newest" ? "newest" : undefined,
        }}
        page={page}
        pages={pages}
      />
    </>
  );
}
