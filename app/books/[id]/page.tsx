import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getUser } from "@/lib/session";
import { isBlockedBetween } from "@/lib/blocks";
import { getT } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";
import {
  bookLanguage,
  condition as condLabel,
  genre as genreLabel,
} from "@/lib/i18n/labels";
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
import { buyLinks } from "@/lib/monetize";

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
  const { t, locale } = await getT();
  if (!book) return { title: t("book.notFound") };
  const available = book.status === "AVAILABLE";
  const base = {
    title: book.title,
    author: book.author,
    condition: condLabel(t, book.condition),
    city: book.owner.city,
  };
  const description = book.language
    ? t("book.metaDescriptionLang", {
        ...base,
        language: bookLanguage(book.language, locale, t),
      })
    : t("book.metaDescription", base);
  const title = t("book.titleBy", { title: book.title, author: book.author });
  return {
    title,
    description,
    openGraph: { title, description, type: "article" },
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
          {t("book.back")}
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
              <span className={chip}>{condLabel(t, book.condition)}</span>
              {book.language && (
                <span className={chip}>
                  {bookLanguage(book.language, locale, t)}
                </span>
              )}
              {book.genre && (
                <span className={chip}>{genreLabel(t, book.genre)}</span>
              )}
            </div>
            {book.edition && (
              <p className="text-sm text-gray-600">
                {t("book.edition", { edition: book.edition })}
              </p>
            )}
            {book.isbn && (
              <p className="text-sm text-gray-500">
                {t("book.isbn", { isbn: book.isbn })}
              </p>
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
                {swapsText(t, swaps.get(book.ownerId))} ·{" "}
                {t("book.memberSince", {
                  date: memberSince(book.owner.createdAt, locale),
                })}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3 border-t border-gray-200 pt-4">
          {!available && (
            <p className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {book.status === "RESERVED"
                ? t("book.reserved")
                : t("book.unavailable")}
            </p>
          )}
          {available && me === book.ownerId && (
            <p className="text-sm text-gray-600">
              {rich(t("book.yours"), {
                a: (c) => (
                  <Link href="/my-books" className="underline">
                    {c}
                  </Link>
                ),
              })}
            </p>
          )}
          {available && me !== book.ownerId && (
            <OfferForm bookId={book.id} signedIn={Boolean(me)} mine={mine} />
          )}
          {(() => {
            const links = buyLinks(book);
            return (
              links.length > 0 && (
                <div className="rounded-md bg-gray-50 px-4 py-3 text-sm">
                  <p className="font-medium">{t("buy.title")}</p>
                  <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                    {links.map((l) => (
                      <a
                        key={l.shop}
                        href={l.url}
                        target="_blank"
                        rel="sponsored nofollow noopener"
                        className="font-medium text-emerald-700 underline"
                      >
                        {t(
                          l.shop === "bookshop" ? "buy.bookshop" : "buy.amazon",
                        )}
                      </a>
                    ))}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {t("buy.disclosure")}
                  </p>
                </div>
              )
            );
          })()}
          <ShareButton
            title={t("book.titleBy", {
              title: book.title,
              author: book.author,
            })}
            text={t("book.shareText", { title: book.title })}
          />
        </div>
      </article>

      {more.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl">
            {t("book.moreFrom", { name: book.owner.name })}
          </h2>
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
