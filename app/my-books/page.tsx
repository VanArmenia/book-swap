import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";
import { bookLanguage, condition as condLabel } from "@/lib/i18n/labels";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import { deleteBook } from "@/lib/actions";
import { bookImage } from "@/lib/ratings";
import BookForm from "@/components/book-form";
import BookCover from "@/components/book-cover";
import StatusBadge from "@/components/status-badge";

export default async function Page() {
  const ownerId = await requireUserId();
  const { t, locale } = await getT();
  const books = await db.book.findMany({
    where: { ownerId },
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <div className="space-y-2">
        <h1 className="page-title">{t("mybooks.title")}</h1>
        <p className="text-gray-600">
          {rich(t("mybooks.subtitle"), {
            a: (c) => (
              <Link href="/wishlist" className="underline">
                {c}
              </Link>
            ),
          })}
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[24rem_1fr]">
        <section className="card">
          <h2 className="font-serif text-xl">{t("mybooks.add")}</h2>
          <BookForm />
        </section>

        <section className="space-y-4">
          <h2 className="font-serif text-xl">
            {t("mybooks.shelf", { count: books.length })}
          </h2>
          {books.length === 0 && (
            <p className="card py-10 text-center text-gray-600">
              {t("mybooks.empty")}
            </p>
          )}
          {books.map((b) => (
            <article key={b.id} className="card">
              <div className="flex gap-4">
                <BookCover
                  title={b.title}
                  src={bookImage(b)}
                  className="h-28 w-20"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <h3 className="font-serif text-lg leading-snug">{b.title}</h3>
                  <p className="text-sm text-gray-600">
                    {b.author} · {condLabel(t, b.condition)}
                    {b.language
                      ? ` · ${bookLanguage(b.language, locale, t)}`
                      : ""}
                  </p>
                  <StatusBadge status={b.status} />
                </div>
              </div>
              {b.status === "AVAILABLE" && (
                <div className="flex flex-wrap items-start gap-3 border-t border-gray-200 pt-3">
                  <details className="w-full">
                    <summary className="cursor-pointer text-sm font-medium text-emerald-700">
                      {t("mybooks.edit")}
                    </summary>
                    <div className="mt-3 rounded-xl bg-white p-4">
                      <BookForm book={b} />
                    </div>
                  </details>
                  <Link
                    href={`/books/${b.id}`}
                    className="btn-outline px-3 py-1.5 text-sm"
                  >
                    {t("mybooks.viewShare")}
                  </Link>
                  <form action={deleteBook}>
                    <input type="hidden" name="id" value={b.id} />
                    <button className="btn-outline px-3 py-1.5 text-sm text-red-700">
                      {t("mybooks.remove")}
                    </button>
                  </form>
                </div>
              )}
            </article>
          ))}
        </section>
      </div>
    </>
  );
}
