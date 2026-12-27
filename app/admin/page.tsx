import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

const DAY = 24 * 60 * 60 * 1000;
const n = (v: number) => v.toLocaleString("en-US");
const pct = (a: number, b: number) =>
  b ? `${Math.round((a / b) * 100)}%` : "–";

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="card !p-4">
      <p className="text-3xl font-semibold tracking-tight">
        {typeof value === "number" ? n(value) : value}
      </p>
      <p className="text-sm text-gray-700">{label}</p>
      {hint && <p className="muted">{hint}</p>}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Top({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; count: number }[];
}) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="card !p-4">
      <p className="mb-2 font-medium">{title}</p>
      {rows.length === 0 && <p className="muted">No data yet.</p>}
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.label} className="text-sm">
            <div className="flex justify-between gap-2">
              <span className="truncate">{r.label}</span>
              <span className="text-gray-600">{n(r.count)}</span>
            </div>
            <div className="h-1.5 rounded-full bg-gray-100">
              <div
                className="h-1.5 rounded-full bg-emerald-600"
                style={{ width: `${(r.count / max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function Page() {
  await requireAdmin();

  // All periods use UTC calendar boundaries
  const now = new Date();
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const year = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  const since30 = new Date(today.getTime() - 29 * DAY);
  const live = { deletedAt: null };

  const periods = [
    ["Today", today],
    ["This month", month],
    ["This year", year],
  ] as const;

  const [
    users,
    suspended,
    deletedUsers,
    usersWithBooks,
    books,
    availableBooks,
    reservedBooks,
    swappedBooks,
    booksWithPhoto,
    swapGroups,
    completedAll,
    completedFinished,
    wishes,
    messages,
    ratingAgg,
    openReports,
    totalReports,
    blocks,
    cities,
    genres,
    languages,
    recentCompleted,
    topRequested,
    requestedGenres,
    unusedCount,
    unusedOld,
    unusedList,
  ] = await Promise.all([
    db.profile.count({ where: live }),
    db.profile.count({ where: { ...live, suspendedAt: { not: null } } }),
    db.profile.count({ where: { deletedAt: { not: null } } }),
    db.profile.count({ where: { ...live, books: { some: {} } } }),
    db.book.count(),
    db.book.count({ where: { status: "AVAILABLE" } }),
    db.book.count({ where: { status: "RESERVED" } }),
    db.book.count({ where: { status: "SWAPPED" } }),
    db.book.count({ where: { hasPhoto: true } }),
    db.swapRequest.groupBy({ by: ["status"], _count: { _all: true } }),
    db.swapRequest.count({ where: { status: "COMPLETED" } }),
    db.swapRequest.findMany({
      where: {
        status: "COMPLETED",
        acceptedAt: { not: null },
        completedAt: { not: null },
      },
      select: { acceptedAt: true, completedAt: true },
      take: 2000,
      orderBy: { completedAt: "desc" },
    }),
    db.wishlistItem.count(),
    db.message.count(),
    db.rating.aggregate({ _avg: { score: true }, _count: { _all: true } }),
    db.report.count({ where: { resolved: false } }),
    db.report.count(),
    db.block.count(),
    db.profile.groupBy({
      by: ["city"],
      where: { ...live, city: { not: "" } },
      _count: { _all: true },
      orderBy: { _count: { city: "desc" } },
      take: 8,
    }),
    db.book.groupBy({
      by: ["genre"],
      where: { genre: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { genre: "desc" } },
      take: 8,
    }),
    db.book.groupBy({
      by: ["language"],
      where: { language: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { language: "desc" } },
      take: 8,
    }),
    db.swapRequest.findMany({
      where: { status: "COMPLETED", completedAt: { gte: since30 } },
      select: { completedAt: true },
    }),
    db.swapRequest.groupBy({
      by: ["requestedId"],
      _count: { _all: true },
      orderBy: { _count: { requestedId: "desc" } },
      take: 8,
    }),
    db.$queryRaw<
      { genre: string; count: bigint }[]
    >`SELECT b."genre" AS genre, COUNT(*) AS count FROM "SwapRequest" s JOIN "Book" b ON b."id" = s."requestedId" WHERE b."genre" IS NOT NULL GROUP BY b."genre" ORDER BY COUNT(*) DESC LIMIT 8`,
    db.profile.count({ where: { ...live, books: { none: {} } } }),
    db.profile.count({
      where: {
        ...live,
        books: { none: {} },
        createdAt: { lt: new Date(now.getTime() - 7 * DAY) },
      },
    }),
    db.profile.findMany({
      where: { ...live, books: { none: {} } },
      select: {
        id: true,
        name: true,
        email: true,
        city: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
  ]);
  const requestedBooks = await db.book.findMany({
    where: { id: { in: topRequested.map((r) => r.requestedId) } },
    select: { id: true, title: true, author: true },
  });
  const bookById = new Map(requestedBooks.map((b) => [b.id, b]));

  // Per-period counts (new members, books listed, swaps requested, swaps completed)
  const perPeriod = await Promise.all(
    periods.map(async ([label, from]) => {
      const [u, b, s, c] = await Promise.all([
        db.profile.count({ where: { createdAt: { gte: from } } }),
        db.book.count({ where: { createdAt: { gte: from } } }),
        db.swapRequest.count({ where: { createdAt: { gte: from } } }),
        db.swapRequest.count({
          where: { status: "COMPLETED", completedAt: { gte: from } },
        }),
      ]);
      return { label, u, b, s, c };
    }),
  );

  const swapBy = Object.fromEntries(
    swapGroups.map((g) => [g.status, g._count._all]),
  ) as Record<string, number>;
  const swapsTotal = swapGroups.reduce((a, g) => a + g._count._all, 0);
  const decided =
    (swapBy.COMPLETED ?? 0) + (swapBy.DECLINED ?? 0) + (swapBy.CANCELLED ?? 0);
  const avgDays = completedFinished.length
    ? completedFinished.reduce(
        (a, s) => a + (s.completedAt!.getTime() - s.acceptedAt!.getTime()),
        0,
      ) /
      completedFinished.length /
      DAY
    : null;
  const undated =
    completedAll -
    (await db.swapRequest.count({
      where: { status: "COMPLETED", completedAt: { not: null } },
    }));

  // Completed swaps per day for the last 30 days
  const days = Array.from(
    { length: 30 },
    (_, i) => new Date(since30.getTime() + i * DAY),
  );
  const perDay = days.map(
    (d) =>
      recentCompleted.filter(
        (s) =>
          s.completedAt! >= d && s.completedAt! < new Date(d.getTime() + DAY),
      ).length,
  );
  const peak = Math.max(1, ...perDay);

  return (
    <>
      <div className="space-y-2">
        <h1 className="page-title">Statistics</h1>
        <p className="text-gray-600">
          Live numbers from the database. Days, months and years use UTC.{" "}
          <Link
            href="/admin/reports"
            className="text-emerald-700 hover:underline"
          >
            Reports{openReports ? ` (${openReports} open)` : ""} →
          </Link>
        </p>
      </div>

      <Section title="Overview">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat
            label="Members"
            value={users}
            hint={`${n(usersWithBooks)} have listed a book`}
          />
          <Stat
            label="Books listed"
            value={books}
            hint={`${n(availableBooks)} available · ${n(reservedBooks)} reserved · ${n(swappedBooks)} swapped`}
          />
          <Stat
            label="Swaps completed"
            value={completedAll}
            hint={`of ${n(swapsTotal)} requested`}
          />
          <Stat
            label="Open reports"
            value={openReports}
            hint={`${n(totalReports)} in total`}
          />
        </div>
      </Section>

      <Section title="Activity by period">
        <div className="card overflow-x-auto !p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-gray-600">
                <th className="px-4 py-3 font-medium">Period</th>
                <th className="px-4 py-3 font-medium">New members</th>
                <th className="px-4 py-3 font-medium">Books listed</th>
                <th className="px-4 py-3 font-medium">Swaps requested</th>
                <th className="px-4 py-3 font-medium">Swaps completed</th>
              </tr>
            </thead>
            <tbody>
              {perPeriod.map((r) => (
                <tr key={r.label} className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium">{r.label}</td>
                  <td className="px-4 py-3">{n(r.u)}</td>
                  <td className="px-4 py-3">{n(r.b)}</td>
                  <td className="px-4 py-3">{n(r.s)}</td>
                  <td className="px-4 py-3">{n(r.c)}</td>
                </tr>
              ))}
              <tr className="bg-gray-50 font-medium">
                <td className="px-4 py-3">All time</td>
                <td className="px-4 py-3">{n(users + deletedUsers)}</td>
                <td className="px-4 py-3">{n(books)}</td>
                <td className="px-4 py-3">{n(swapsTotal)}</td>
                <td className="px-4 py-3">{n(completedAll)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        {undated > 0 && (
          <p className="muted">
            {n(undated)} swap{undated === 1 ? " was" : "s were"} completed
            before completion dates were recorded, so they only count under “All
            time”.
          </p>
        )}
      </Section>

      <Section title="Completed swaps, last 30 days">
        <div className="card !p-4">
          <div
            className="flex h-28 items-end gap-1"
            role="img"
            aria-label="Completed swaps per day for the last 30 days"
          >
            {perDay.map((c, i) => (
              <div
                key={i}
                className="flex flex-1 flex-col justify-end"
                title={`${days[i].toISOString().slice(0, 10)}: ${c}`}
              >
                <div
                  className={c ? "rounded-t bg-emerald-600" : "bg-gray-200"}
                  style={{ height: c ? `${(c / peak) * 100}%` : "2px" }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs text-gray-500">
            <span>{days[0].toISOString().slice(5, 10)}</span>
            <span>peak {peak} per day</span>
            <span>{days[29].toISOString().slice(5, 10)}</span>
          </div>
        </div>
      </Section>

      <Section title="Swaps">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Pending" value={swapBy.PENDING ?? 0} />
          <Stat label="Accepted, in progress" value={swapBy.ACCEPTED ?? 0} />
          <Stat
            label="Success rate"
            value={pct(swapBy.COMPLETED ?? 0, decided)}
            hint="completed of all finished (completed, declined, cancelled)"
          />
          <Stat
            label="Average time to complete"
            value={
              avgDays === null
                ? "–"
                : `${avgDays < 10 ? avgDays.toFixed(1) : Math.round(avgDays)} days`
            }
            hint="from accepted to both confirmed"
          />
          <Stat label="Declined" value={swapBy.DECLINED ?? 0} />
          <Stat label="Cancelled" value={swapBy.CANCELLED ?? 0} />
          <Stat
            label="Average rating"
            value={ratingAgg._avg.score ? ratingAgg._avg.score.toFixed(2) : "–"}
            hint={`${n(ratingAgg._count._all)} ratings`}
          />
          <Stat label="Chat messages" value={messages} />
        </div>
      </Section>

      <Section title="Most requested">
        <div className="grid gap-3 md:grid-cols-2">
          <Top
            title="Books with the most swap requests"
            rows={topRequested.map((r) => {
              const b = bookById.get(r.requestedId);
              return {
                label: b ? `${b.title} · ${b.author}` : "(removed book)",
                count: r._count._all,
              };
            })}
          />
          <Top
            title="Genres with the most swap requests"
            rows={requestedGenres.map((g) => ({
              label: g.genre,
              count: Number(g.count),
            }))}
          />
        </div>
      </Section>

      <Section title="Members without books">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat
            label="Never listed a book"
            value={unusedCount}
            hint={`${pct(unusedCount, users)} of members`}
          />
          <Stat
            label="…and joined over 7 days ago"
            value={unusedOld}
            hint="most likely to have dropped off"
          />
        </div>
        {unusedList.length > 0 && (
          <div className="card overflow-x-auto !p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-gray-600">
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">City</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody>
                {unusedList.map((m) => (
                  <tr key={m.id} className="border-b last:border-0">
                    <td className="px-4 py-3">
                      {m.name} <span className="text-gray-500">{m.email}</span>
                    </td>
                    <td className="px-4 py-3">{m.city || "–"}</td>
                    <td className="px-4 py-3">
                      {m.createdAt.toISOString().slice(0, 10)}{" "}
                      <span className="text-gray-500">
                        (
                        {Math.floor(
                          (now.getTime() - m.createdAt.getTime()) / DAY,
                        )}{" "}
                        days ago)
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {unusedCount > unusedList.length && (
          <p className="muted">
            Showing the {unusedList.length} newest of {n(unusedCount)}.
          </p>
        )}
      </Section>

      <Section title="Community">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Wishlist entries" value={wishes} />
          <Stat label="Books with a photo" value={pct(booksWithPhoto, books)} />
          <Stat label="Suspended members" value={suspended} />
          <Stat
            label="Blocks · deleted accounts"
            value={`${n(blocks)} · ${n(deletedUsers)}`}
          />
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <Top
            title="Top cities (members)"
            rows={cities.map((c) => ({ label: c.city, count: c._count._all }))}
          />
          <Top
            title="Top genres (books)"
            rows={genres.map((g) => ({
              label: g.genre!,
              count: g._count._all,
            }))}
          />
          <Top
            title="Languages (books)"
            rows={languages.map((l) => ({
              label: (() => {
                try {
                  return (
                    new Intl.DisplayNames(["en"], { type: "language" }).of(
                      l.language!,
                    ) ?? l.language!
                  );
                } catch {
                  return l.language!;
                }
              })(),
              count: l._count._all,
            }))}
          />
        </div>
      </Section>
    </>
  );
}
