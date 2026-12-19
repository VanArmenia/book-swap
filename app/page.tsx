import Link from "next/link";
import { db } from "@/lib/db";
import { getUser } from "@/lib/session";
import { bookImage } from "@/lib/ratings";
import Notice from "@/components/notice";

const green =
  "inline-flex items-center gap-2 rounded-md bg-emerald-700 px-6 py-3 font-medium text-white hover:bg-emerald-800";
const outline =
  "inline-flex items-center gap-2 rounded-md border border-gray-300 px-6 py-3 font-medium hover:bg-gray-50";
const tints = [
  "bg-emerald-100",
  "bg-amber-100",
  "bg-rose-100",
  "bg-sky-100",
  "bg-violet-100",
  "bg-orange-100",
];
const tilt = [
  "-rotate-6",
  "rotate-3",
  "-rotate-2",
  "rotate-6",
  "rotate-1",
  "-rotate-3",
];
const lift = ["mt-6", "-mt-2", "mt-12", "mt-0", "mt-8", "-mt-4"];

async function latestBooks() {
  try {
    return await db.book.findMany({
      where: { status: "AVAILABLE", owner: { suspendedAt: null } },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: {
        id: true,
        title: true,
        author: true,
        hasPhoto: true,
        coverUrl: true,
      },
    });
  } catch {
    return []; // the home page still works if the database is unreachable
  }
}

function Card({
  title,
  children,
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl bg-gray-50 p-6 space-y-4 ${className}`}>
      <h3 className="text-xl font-semibold">{title}</h3>
      {children}
    </div>
  );
}

const Bullets = ({ items }: { items: string[] }) => (
  <ul className="list-disc pl-5 space-y-1 text-gray-700">
    {items.map((i) => (
      <li key={i}>{i}</li>
    ))}
  </ul>
);

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { notice } = await searchParams;
  const [books, user] = await Promise.all([latestBooks(), getUser()]);

  return (
    <div className="space-y-20 pb-10">
      <Notice code={notice} />
      {/* Hero */}
      <section className="text-center space-y-6 pt-6">
        <h1 className="font-serif text-4xl sm:text-5xl leading-tight">
          Swap the books you&apos;ve read
          <br className="hidden sm:block" /> for the ones you want
        </h1>
        <p className="mx-auto max-w-xl text-lg text-gray-700">
          List the books on your shelf, find readers nearby and trade. No money,
          no waiting, and every finished book gets a second life.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {user ? (
            <>
              <Link href="/books" className={green}>
                Browse books →
              </Link>
              <Link href="/my-books" className={outline}>
                My books
              </Link>
            </>
          ) : (
            <>
              <Link href="/register" className={green}>
                Join for free →
              </Link>
              <Link href="/books" className={outline}>
                Browse books
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Fresh on the shelves: real listings, or sample tiles when there are none yet */}
      <section aria-label="Recently listed books" className="space-y-4">
        <div className="flex flex-wrap justify-center items-start gap-x-3 gap-y-2 px-2 min-h-56">
          {(books.length ? books : []).map((b, i) => {
            const img = bookImage(b);
            return (
              <Link
                key={b.id}
                href="/books"
                title={`${b.title} · ${b.author}`}
                className={`${tilt[i % 6]} ${lift[i % 6]} block h-36 w-24 overflow-hidden rounded shadow-md transition hover:scale-105 hover:rotate-0 sm:h-40 sm:w-28`}
              >
                {img ? (
                  <img
                    src={img}
                    alt={b.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span
                    className={`${tints[i % 6]} flex h-full w-full items-center p-2 text-center font-serif text-sm leading-tight`}
                  >
                    {b.title}
                  </span>
                )}
              </Link>
            );
          })}
          {books.length === 0 &&
            [
              "Your first book",
              "Your second",
              "A friend's book",
              "A hidden gem",
              "Your next read",
            ].map((t, i) => (
              <span
                key={t}
                className={`${tilt[i]} ${lift[i]} ${tints[i]} flex h-36 w-24 items-center rounded p-2 text-center font-serif text-sm shadow-md sm:h-40 sm:w-28`}
              >
                {t}
              </span>
            ))}
        </div>
        <p className="text-center text-sm text-gray-500">
          {books.length
            ? "Fresh on the shelves. Click a cover to browse."
            : "Be the first to list a book."}
        </p>
      </section>

      {/* Feature cards */}
      <section className="space-y-8">
        <h2 className="font-serif text-3xl text-center leading-tight">
          Everything you need to trade books with other readers
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Card title="List your books in seconds" className="md:col-span-2">
            <Bullets
              items={[
                "Search by title or author",
                "Or type in an ISBN",
                "Add a photo of your own copy",
                "Say if it's new, good or worn",
              ]}
            />
          </Card>
          <Card title="Find your next read">
            <div className="rounded-xl bg-white p-3 shadow-sm text-sm space-y-1">
              <p className="font-semibold">Search</p>
              <p className="text-gray-500">title, author or city…</p>
            </div>
            <p className="text-gray-700">
              Browse what readers near you are giving away.
            </p>
          </Card>

          <Card title="Offer a swap">
            <div className="rounded-xl bg-white p-3 shadow-sm text-sm space-y-2">
              <p>
                Your <b>book</b> for their <b>book</b>
              </p>
              <p className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs">
                pending
              </p>
            </div>
            <p className="text-gray-700">
              Pick one of your books to offer. The owner accepts or declines.
            </p>
          </Card>
          <Card title="Chat to arrange the handover">
            <div className="rounded-xl bg-white p-3 shadow-sm text-sm space-y-1">
              <p>
                <b>Sam</b> Saturday at the café?
              </p>
              <p>
                <b>You</b> Perfect, see you there.
              </p>
            </div>
          </Card>
          <Card title="Rate your swap partner">
            <div className="rounded-xl bg-white p-3 shadow-sm text-sm space-y-1">
              <p className="text-amber-500 text-lg">★★★★★</p>
              <p className="text-gray-500">
                &quot;Book arrived as described.&quot;
              </p>
            </div>
          </Card>

          <Card title="Stay in the loop" className="md:col-span-3">
            <Bullets
              items={[
                "An email when someone asks for your book",
                "An email when your request is accepted or declined",
                "A heads-up when a swap is complete so you can rate it",
              ]}
            />
          </Card>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="rounded-2xl bg-gray-50 px-6 py-14 text-center space-y-6">
        <h2 className="font-serif text-3xl">Ready to clear your shelf?</h2>
        <Link href={user ? "/my-books" : "/register"} className={green}>
          {user ? "Add a book →" : "Sign up now →"}
        </Link>
      </section>
    </div>
  );
}
