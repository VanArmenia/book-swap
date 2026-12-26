import Link from "next/link";
import { db } from "@/lib/db";
import { getUser } from "@/lib/session";
import { bookImage } from "@/lib/ratings";
import Notice from "@/components/notice";
import { getT } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";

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
  const { t } = await getT();

  return (
    <div className="space-y-20 pb-10">
      <Notice code={notice} />
      {/* Hero */}
      <section className="text-center space-y-6 pt-6">
        <h1 className="font-serif text-4xl sm:text-5xl leading-tight">
          {t("home.title1")}
          <br className="hidden sm:block" /> {t("home.title2")}
        </h1>
        <p className="mx-auto max-w-xl text-lg text-gray-700">
          {t("home.subtitle")}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {user ? (
            <>
              <Link href="/books" className={green}>
                {t("home.browse")}
              </Link>
              <Link href="/my-books" className={outline}>
                {t("nav.myBooks")}
              </Link>
            </>
          ) : (
            <>
              <Link href="/register" className={green}>
                {t("home.join")}
              </Link>
              <Link href="/books" className={outline}>
                {t("home.browseShort")}
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Fresh on the shelves: real listings, or sample tiles when there are none yet */}
      <section aria-label={t("home.recentLabel")} className="space-y-4">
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
              t("home.sample1"),
              t("home.sample2"),
              t("home.sample3"),
              t("home.sample4"),
              t("home.sample5"),
            ].map((label, i) => (
              <span
                key={i}
                className={`${tilt[i]} ${lift[i]} ${tints[i]} flex h-36 w-24 items-center rounded p-2 text-center font-serif text-sm shadow-md sm:h-40 sm:w-28`}
              >
                {label}
              </span>
            ))}
        </div>
        <p className="text-center text-sm text-gray-500">
          {books.length ? t("home.fresh") : t("home.beFirst")}
        </p>
      </section>

      {/* Feature cards */}
      <section className="space-y-8">
        <h2 className="font-serif text-3xl text-center leading-tight">
          {t("home.featuresTitle")}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Card title={t("home.list.title")} className="md:col-span-2">
            <Bullets
              items={[
                t("home.list.i1"),
                t("home.list.i2"),
                t("home.list.i3"),
                t("home.list.i4"),
              ]}
            />
          </Card>
          <Card title={t("home.find.title")}>
            <div className="rounded-xl bg-white p-3 shadow-sm text-sm space-y-1">
              <p className="font-semibold">{t("home.find.search")}</p>
              <p className="text-gray-500">{t("home.find.hint")}</p>
            </div>
            <p className="text-gray-700">{t("home.find.text")}</p>
          </Card>

          <Card title={t("home.offer.title")}>
            <div className="rounded-xl bg-white p-3 shadow-sm text-sm space-y-2">
              <p>{rich(t("home.offer.mock"), { b: (c) => <b>{c}</b> })}</p>
              <p className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs">
                {t("home.offer.pending")}
              </p>
            </div>
            <p className="text-gray-700">{t("home.offer.text")}</p>
          </Card>
          <Card title={t("home.chat.title")}>
            <div className="rounded-xl bg-white p-3 shadow-sm text-sm space-y-1">
              <p>
                <b>{t("home.chat.sam")}</b> {t("home.chat.m1")}
              </p>
              <p>
                <b>{t("home.chat.you")}</b> {t("home.chat.m2")}
              </p>
            </div>
          </Card>
          <Card title={t("home.rate.title")}>
            <div className="rounded-xl bg-white p-3 shadow-sm text-sm space-y-1">
              <p className="text-amber-500 text-lg">★★★★★</p>
              <p className="text-gray-500">“{t("home.rate.quote")}”</p>
            </div>
          </Card>

          <Card title={t("home.loop.title")} className="md:col-span-3">
            <Bullets
              items={[t("home.loop.i1"), t("home.loop.i2"), t("home.loop.i3")]}
            />
          </Card>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="rounded-2xl bg-gray-50 px-6 py-14 text-center space-y-6">
        <h2 className="font-serif text-3xl">{t("home.cta.title")}</h2>
        <Link href={user ? "/my-books" : "/register"} className={green}>
          {user ? t("home.cta.add") : t("home.cta.signup")}
        </Link>
      </section>
    </div>
  );
}
