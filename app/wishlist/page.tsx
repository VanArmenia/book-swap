import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getUser } from "@/lib/session";
import { addWish, deleteWish } from "@/lib/actions";
import { blockedWith } from "@/lib/blocks";
import { bookImage } from "@/lib/ratings";
import { fits, wishlistMatches } from "@/lib/wishlist";
import Notice from "@/components/notice";
import BookCover from "@/components/book-cover";
import BrowseTabs from "@/components/browse-tabs";
import Pagination from "@/components/pagination";

const PAGE_SIZE = 20;

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; notice?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 100);
  const me = (await getUser())?.id;
  const profile = me ? await db.profile.findUnique({ where: { id: me }, select: { deletedAt: true, suspendedAt: true } }) : null;
  const member = Boolean(profile && !profile.deletedAt && !profile.suspendedAt);
  const hidden = me ? await blockedWith(me) : [];

  const mineWishes = member && me ? await db.wishlistItem.findMany({ where: { ownerId: me }, orderBy: { createdAt: "desc" } }) : [];
  const { books: matches, total: matchTotal } = member && me ? await wishlistMatches(me, hidden, 6) : { books: [], total: 0 };
  const myBooks = member && me ? await db.book.findMany({ where: { ownerId: me, status: "AVAILABLE" }, select: { title: true, author: true } }) : [];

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
    where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
    include: { owner: { select: { id: true, name: true, city: true } } },
  });

  return (<>
    <Notice code={sp.notice} />
    <section className="space-y-4">
      <div className="space-y-2">
        <h1 className="page-title">Wanted list</h1>
        <p className="text-gray-600">Tell the community what you&apos;re looking for, or see what others want. If you own a book someone wants, you&apos;ll see it here.</p>
      </div>
      <BrowseTabs active="wanted" />
    </section>

    {member ? (
      <section className="grid items-start gap-6 lg:grid-cols-[24rem_1fr]">
        <div className="card">
          <h2 className="font-serif text-xl">Add to your wishlist</h2>
          <form action={addWish} className="form">
            <label className="field">Title
              <input name="title" required maxLength={200} placeholder="e.g. The Hobbit" />
            </label>
            <label className="field">Author <span className="muted">(optional)</span>
              <input name="author" maxLength={200} placeholder="e.g. J.R.R. Tolkien" />
            </label>
            <label className="field">Note <span className="muted">(optional)</span>
              <input name="note" maxLength={300} placeholder="e.g. any edition, paperback preferred" />
            </label>
            <button>Add to wishlist</button>
          </form>
        </div>
        <div className="space-y-4">
          <h2 className="font-serif text-xl">Your wishlist ({mineWishes.length})</h2>
          {mineWishes.length === 0 && <p className="card py-8 text-center text-gray-600">Nothing yet. Add a book you&apos;d love to find.</p>}
          {mineWishes.map((w) => (
            <div key={w.id} className="card flex items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-serif text-lg leading-snug">{w.title}</p>
                {w.author && <p className="text-sm text-gray-600">{w.author}</p>}
                {w.note && <p className="text-sm text-gray-500">{w.note}</p>}
              </div>
              <form action={deleteWish}>
                <input type="hidden" name="id" value={w.id} />
                <button className="btn-outline px-3 py-1.5 text-sm">Remove</button>
              </form>
            </div>
          ))}
        </div>
      </section>
    ) : (
      <p className="card text-center text-gray-600">
        <Link href={me ? "/profile" : "/register"} className="underline">{me ? "Finish your profile" : "Join"}</Link> to keep your own wishlist{me ? "" : ", or "}
        {!me && <><Link href="/login" className="underline">log in</Link></>}.
      </p>
    )}

    {matchTotal > 0 && (
      <section className="space-y-4">
        <h2 className="font-serif text-2xl">Available now from your wishlist ({matchTotal})</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {matches.map((b) => (
            <article key={b.id} className="card flex gap-4 p-4">
              <BookCover title={b.title} src={bookImage(b)} className="h-28 w-20" compact />
              <div className="min-w-0 space-y-1">
                <p className="font-serif leading-snug">{b.title}</p>
                <p className="text-sm text-gray-600">{b.author} · {b.condition}</p>
                <p className="text-sm">
                  <Link href={`/users/${b.owner.id}`} className="font-medium underline">{b.owner.name}</Link>
                  <span className="text-gray-500"> · {b.owner.city}</span>
                </p>
                <Link href={`/books?q=${encodeURIComponent(b.title)}`} className="text-sm font-medium text-emerald-700 underline">Offer a swap</Link>
              </div>
            </article>
          ))}
        </div>
        {matchTotal > matches.length && <p className="muted">Showing {matches.length} of {matchTotal}.</p>}
      </section>
    )}

    <section className="space-y-4">
      <h2 className="font-serif text-2xl">Wanted by members</h2>
      <form className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="Title or author" aria-label="Search the wanted list" className="min-w-0 flex-1 px-4" />
        <button>Search</button>
      </form>
      {q && <p className="muted">{total} found. <Link href="/wishlist" className="underline">Clear search</Link></p>}
      {wanted.length === 0 && <p className="card py-8 text-center text-gray-600">{q ? "No matching wishes." : "Nobody has added a wish yet."}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {wanted.map((w) => {
          const have = myBooks.some((b) => fits(w, b));
          return (
            <article key={w.id} className="card space-y-1 p-4">
              <p className="font-serif text-lg leading-snug">{w.title}</p>
              {w.author && <p className="text-sm text-gray-600">{w.author}</p>}
              {w.note && <p className="text-sm text-gray-500">{w.note}</p>}
              <p className="text-sm">
                <Link href={`/users/${w.owner.id}`} className="font-medium underline">{w.owner.name}</Link>
                <span className="text-gray-500"> · {w.owner.city}</span>
              </p>
              {have && <span className="badge bg-emerald-100 text-emerald-800">You have this book</span>}
            </article>
          );
        })}
      </div>
      <Pagination path="/wishlist" params={{ q }} page={page} pages={pages} />
    </section>
  </>);
}
