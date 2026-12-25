import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getUser } from "@/lib/session";
import { isBlockedBetween } from "@/lib/blocks";
import { getT } from "@/lib/i18n/server";
import {
  bookImage,
  memberSince,
  ratingsFor,
  stars,
  swapCounts,
  swapsText,
} from "@/lib/ratings";
import BookCover from "@/components/book-cover";
import OfferForm from "@/components/offer-form";
import ShareButton from "@/components/share-button";

const load = (id: string) =>
  db.book.findFirst({
    where: { id, owner: { suspendedAt: null, deletedAt: null } },
    include: {
      owner: { select: { id: true, name: true, city: true, createdAt: true } },
    },
  });

// Title, description and preview image for links shared on social media or in chats
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const book = await load((await params).id);
  if (!book) return { title: "Book not found" };
  const available = book.status === "AVAILABLE";
  const description = `${book.title} by ${book.author}. ${book.condition} copy${book.language ? ` in ${book.language}` : ""}, offered for a swap in ${book.owner.city}.`;
  return {
    title: `${book.title} by ${book.author}`,
    description,
    openGraph: {
      title: `${book.title} by ${book.author}`,
      description,
      type: "article",
    },
    robots: available ? undefined : { index: false },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const book = await load(id);
  const me = (await getUser())?.id;
  if (
    !book ||
    (me && me !== book.ownerId && (await isBlockedBetween(me, book.ownerId)))
  )
    notFound();

  const { t, locale } = await getT();
  const available = book.status === "AVAILABLE";
  const mine = me
    ? await db.book.findMany({
        where: { ownerId: me, status: "AVAILABLE" },
        select: { id: true, title: true },
      })
    : [];
  const [rating, swaps, more] = await Promise.all([
    ratingsFor([book.ownerId]),
    swapCounts([book.ownerId]),
    db.book.findMany({
      where: {
        ownerId: book.ownerId,
        status: "AVAILABLE",
        id: { not: book.id },
      },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
  ]);
  const chip = "badge border border-gray-200 bg-white text-gray-700";

  return (
    <>
      <p className="text-sm">
        <Link href="/books" className="text-gray-600 underline">
          ← All books
        </Link>
      </p>
      <article className="card space-y-5">
        <div className="flex flex-col gap-6 sm:flex-row">
          <BookCover
            title={book.title}
            src={bookImage(book)}
            className="h-60 w-40 self-center sm:self-start"
          />
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <h1 className="page-title">{book.title}</h1>
              <p className="text-lg text-gray-600">{book.author}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className={chip}>{book.condition}</span>
              {book.language && <span className={chip}>{book.language}</span>}
              {book.genre && <span className={chip}>{book.genre}</span>}
            </div>
            {book.edition && (
              <p className="text-sm text-gray-600">Edition: {book.edition}</p>
            )}
            {book.isbn && (
              <p className="text-sm text-gray-500">ISBN {book.isbn}</p>
            )}
            <div className="space-y-0.5 border-t border-gray-200 pt-3 text-sm">
              <p>
                <Link
                  href={`/users/${book.owner.id}`}
                  className="font-medium underline"
                >
                  {book.owner.name}
                </Link>
                <span className="text-gray-500"> · {book.owner.city}</span>
              </p>
              <p className="text-gray-500">
                {stars(rating.get(book.ownerId), t)} ·{" "}
                {swapsText(t, swaps.get(book.ownerId))} · Member since{" "}
                {memberSince(book.owner.createdAt, locale)}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3 border-t border-gray-200 pt-4">
          {!available && (
            <p className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900">
              This book is{" "}
              {book.status === "RESERVED"
                ? "reserved for a swap"
                : "no longer available"}
              .
            </p>
          )}
          {available && me === book.ownerId && (
            <p className="text-sm text-gray-600">
              This is your book.{" "}
              <Link href="/my-books" className="underline">
                Edit it on your shelf
              </Link>
              .
            </p>
          )}
          {available && me !== book.ownerId && (
            <OfferForm bookId={book.id} signedIn={Boolean(me)} mine={mine} />
          )}
          <ShareButton
            title={`${book.title} by ${book.author}`}
            text={`${book.title} is up for a swap on BookSwap`}
          />
        </div>
      </article>

      {more.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl">More from {book.owner.name}</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {more.map((b) => (
              <Link
                key={b.id}
                href={`/books/${b.id}`}
                className="card flex flex-col items-center gap-2 p-4 text-center hover:bg-gray-100"
              >
                <BookCover
                  title={b.title}
                  src={bookImage(b)}
                  className="h-36 w-24"
                />
                <p className="font-serif leading-snug">{b.title}</p>
                <p className="text-sm text-gray-600">{b.author}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
