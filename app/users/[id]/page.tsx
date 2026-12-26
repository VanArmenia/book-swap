import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { condition as condLabel } from "@/lib/i18n/labels";
import {
  bookImage,
  memberSince,
  ratingsFor,
  stars,
  swapCounts,
} from "@/lib/ratings";
import { getUser } from "@/lib/session";
import { isBlockedBetween } from "@/lib/blocks";
import Notice from "@/components/notice";
import SafetyMenu from "@/components/safety-menu";
import BookCover from "@/components/book-cover";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const { id } = await params;
  const { notice } = await searchParams;
  const me = (await getUser())?.id;
  const user = await db.profile.findUnique({
    where: { id },
    select: {
      name: true,
      city: true,
      bio: true,
      createdAt: true,
      deletedAt: true,
      suspendedAt: true,
      wishes: { orderBy: { createdAt: "desc" }, take: 20 },
      books: { where: { status: "AVAILABLE" }, orderBy: { createdAt: "desc" } },
      ratingsReceived: {
        include: { rater: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });
  if (
    !user ||
    user.deletedAt ||
    user.suspendedAt ||
    (me && (await isBlockedBetween(me, id)))
  )
    notFound();
  const summary = (await ratingsFor([id])).get(id);
  const { t, locale } = await getT();
  const completed = (await swapCounts([id])).get(id) ?? 0;
  return (
    <>
      <Notice code={notice} />
      <section className="card flex items-center gap-4">
        <span
          aria-hidden
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-serif text-3xl text-emerald-800"
        >
          {user.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 space-y-1">
          <h1 className="page-title">{user.name}</h1>
          <p className="text-gray-600">
            {user.city} · {stars(summary, t)}
          </p>
          <p className="text-sm text-gray-500">
            {t("user.swapsCompleted", { count: completed })} ·{" "}
            {t("book.memberSince", {
              date: memberSince(user.createdAt, locale),
            })}
          </p>
          {user.bio && (
            <p className="whitespace-pre-wrap pt-1 text-gray-700">{user.bio}</p>
          )}
        </div>
      </section>
      {me && me !== id && <SafetyMenu userId={id} returnTo={`/users/${id}`} />}

      <section className="space-y-4">
        <h2 className="font-serif text-2xl">{t("user.available")}</h2>
        {user.books.length === 0 && (
          <p className="card text-center text-gray-600">{t("user.noBooks")}</p>
        )}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {user.books.map((b) => (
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
              <span className="badge border border-gray-200 bg-white text-gray-700">
                {condLabel(t, b.condition)}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {user.wishes.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl">{t("user.lookingFor")}</h2>
          <ul className="card space-y-1.5">
            {user.wishes.map((w) => (
              <li key={w.id}>
                <span className="font-serif">{w.title}</span>
                {w.author && (
                  <span className="text-gray-600"> · {w.author}</span>
                )}
                {w.note && (
                  <span className="text-sm text-gray-500"> ({w.note})</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="font-serif text-2xl">{t("user.reviews")}</h2>
        {user.ratingsReceived.length === 0 && (
          <p className="card text-center text-gray-600">
            {t("user.noReviews")}
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {user.ratingsReceived.map((r) => (
            <div key={r.id} className="card">
              <p>
                <span className="text-lg text-amber-500">
                  {"★".repeat(r.score)}
                  {"☆".repeat(5 - r.score)}
                </span>{" "}
                <span className="text-sm text-gray-600">
                  {t("user.reviewFrom", { name: r.rater.name })}
                </span>
              </p>
              {r.comment && <p className="text-gray-700">“{r.comment}”</p>}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
