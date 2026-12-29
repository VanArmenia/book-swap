import { buyLinks } from "@/lib/monetize";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getUser } from "@/lib/session";
import { addWish, deleteWish } from "@/lib/actions";
import { blockedWith } from "@/lib/blocks";
import { bookImage } from "@/lib/ratings";
import { fits, wishlistMatches } from "@/lib/wishlist";
import { getT } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";
import { condition as condLabel } from "@/lib/i18n/labels";
import Notice from "@/components/notice";
import BookCover from "@/components/book-cover";
import BrowseTabs from "@/components/browse-tabs";
import Pagination from "@/components/pagination";

const PAGE_SIZE = 20;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; notice?: string }>;
}) {
  const sp = await searchParams;
  const { t } = await getT();
  const q = (sp.q ?? "").slice(0, 100);
  const me = (await getUser())?.id;
  const profile = me
    ? await db.profile.findUnique({
        where: { id: me },
        select: { deletedAt: true, suspendedAt: true },
      })
    : null;
  const member = Boolean(profile && !profile.deletedAt && !profile.suspendedAt);
  const hidden = me ? await blockedWith(me) : [];

  const mineWishes =
    member && me
      ? await db.wishlistItem.findMany({
          where: { ownerId: me },
          orderBy: { createdAt: "desc" },
        })
      : [];
  const { books: matches, total: matchTotal } =
    member && me
      ? await wishlistMatches(me, hidden, 6)
      : { books: [], total: 0 };
  const myBooks =
    member && me
      ? await db.book.findMany({
          where: { ownerId: me, status: "AVAILABLE" },
          select: { title: true, author: true },
        })
      : [];

  const contains = { contains: q, mode: "insensitive" as const };
  const where: Prisma.WishlistItemWhereInput = {
    owner: { suspendedAt: null, deletedAt: null },
    ...(me && { ownerId: { notIn: [me, ...hidden] } }),
    ...(q && { OR: [{ title: contains }, { author: contains }] }),
  };
  const total = await db.wishlistItem.count({ where });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(sp.page ?? "1", 10) || 1), pages);
  const wanted = await db.wishlistItem.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    include: { owner: { select: { id: true, name: true, city: true } } },
  });

  return (
    <>
      <Notice code={sp.notice} />
      <section className="space-y-4">
        <div className="space-y-2">
          <h1 className="page-title">{t("wish.title")}</h1>
          <p className="text-gray-600">{t("wish.subtitle")}</p>
        </div>
        <BrowseTabs active="wanted" />
      </section>

      {member ? (
        <section className="grid items-start gap-6 lg:grid-cols-[24rem_1fr]">
          <div className="card">
            <h2 className="font-serif text-xl">{t("wish.addTitle")}</h2>
            <form action={addWish} className="form">
              <label className="field">
                {t("wish.fTitle")}
                <input
                  name="title"
                  required
                  maxLength={200}
                  placeholder={t("wish.phTitle")}
                />
              </label>
              <label className="field">
                {t("wish.fAuthor")}{" "}
                <span className="muted">{t("wish.optional")}</span>
                <input
                  name="author"
                  maxLength={200}
                  placeholder={t("wish.phAuthor")}
                />
              </label>
              <label className="field">
                {t("wish.fNote")}{" "}
                <span className="muted">{t("wish.optional")}</span>
                <input
                  name="note"
                  maxLength={300}
                  placeholder={t("wish.phNote")}
                />
              </label>
              <button>{t("wish.add")}</button>
            </form>
          </div>
          <div className="space-y-4">
            <h2 className="font-serif text-xl">
              {t("wish.yours", { count: mineWishes.length })}
            </h2>
            {mineWishes.length === 0 && (
              <p className="card py-8 text-center text-gray-600">
                {t("wish.empty")}
              </p>
            )}
            {mineWishes.map((w) => (
              <div
                key={w.id}
                className="card flex items-start justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="font-serif text-lg leading-snug">{w.title}</p>
                  {w.author && (
                    <p className="text-sm text-gray-600">{w.author}</p>
                  )}
                  {w.note && <p className="text-sm text-gray-500">{w.note}</p>}
                  {buyLinks(w)
                    .slice(-1)
                    .map((l) => (
                      <a
                        key={l.shop}
                        href={l.url}
                        target="_blank"
                        rel="sponsored nofollow noopener"
                        className="mt-1 inline-block text-sm text-emerald-700 underline"
                      >
                        {t("wish.buyNew")}
                      </a>
                    ))}
                </div>
                <form action={deleteWish}>
                  <input type="hidden" name="id" value={w.id} />
                  <button className="btn-outline px-3 py-1.5 text-sm">
                    {t("wish.remove")}
                  </button>
                </form>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <p className="card text-center text-gray-600">
          {me
            ? rich(t("wish.finishProfile"), {
                a: (c) => (
                  <Link href="/profile" className="underline">
                    {c}
                  </Link>
                ),
              })
            : rich(t("wish.guest"), {
                join: (c) => (
                  <Link href="/register" className="underline">
                    {c}
                  </Link>
                ),
                login: (c) => (
                  <Link href="/login" className="underline">
                    {c}
                  </Link>
                ),
              })}
        </p>
      )}

      {matchTotal > 0 && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl">
            {t("wish.availableNow", { count: matchTotal })}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {matches.map((b) => (
              <article key={b.id} className="card flex gap-4 p-4">
                <BookCover
                  title={b.title}
                  src={bookImage(b)}
                  className="h-28 w-20"
                  compact
                />
                <div className="min-w-0 space-y-1">
                  <p className="font-serif leading-snug">{b.title}</p>
                  <p className="text-sm text-gray-600">
                    {b.author} · {condLabel(t, b.condition)}
                  </p>
                  <p className="text-sm">
                    <Link
                      href={`/users/${b.owner.id}`}
                      className="font-medium underline"
                    >
                      {b.owner.name}
                    </Link>
                    <span className="text-gray-500"> · {b.owner.city}</span>
                  </p>
                  <Link
                    href={`/books?q=${encodeURIComponent(b.title)}`}
                    className="text-sm font-medium text-emerald-700 underline"
                  >
                    {t("wish.offerSwap")}
                  </Link>
                </div>
              </article>
            ))}
          </div>
          {matchTotal > matches.length && (
            <p className="muted">
              {t("wish.showing", { shown: matches.length, total: matchTotal })}
            </p>
          )}
        </section>
      )}

      <section className="space-y-4">
        <h2 className="font-serif text-2xl">{t("wish.wantedBy")}</h2>
        <form className="flex gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder={t("wish.searchPlaceholder")}
            aria-label={t("wish.searchLabel")}
            className="min-w-0 flex-1 px-4"
          />
          <button>{t("browse.search")}</button>
        </form>
        {q && (
          <p className="muted">
            {rich(t("wish.found", { count: total }), {
              a: (c) => (
                <Link href="/wishlist" className="underline">
                  {c}
                </Link>
              ),
            })}
          </p>
        )}
        {wanted.length === 0 && (
          <p className="card py-8 text-center text-gray-600">
            {q ? t("wish.noMatch") : t("wish.none")}
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {wanted.map((w) => {
            const have = myBooks.some((b) => fits(w, b));
            return (
              <article key={w.id} className="card space-y-1 p-4">
                <p className="font-serif text-lg leading-snug">{w.title}</p>
                {w.author && (
                  <p className="text-sm text-gray-600">{w.author}</p>
                )}
                {w.note && <p className="text-sm text-gray-500">{w.note}</p>}
                <p className="text-sm">
                  <Link
                    href={`/users/${w.owner.id}`}
                    className="font-medium underline"
                  >
                    {w.owner.name}
                  </Link>
                  <span className="text-gray-500"> · {w.owner.city}</span>
                </p>
                {have && (
                  <span className="badge bg-emerald-100 text-emerald-800">
                    {t("wish.youHave")}
                  </span>
                )}
              </article>
            );
          })}
        </div>
        <Pagination path="/wishlist" params={{ q }} page={page} pages={pages} />
      </section>
    </>
  );
}
