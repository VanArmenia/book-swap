import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { setReportResolved, suspendUser, unsuspendUser } from "@/lib/actions";

const when = (d: Date) =>
  d.toISOString().slice(0, 16).replace("T", " ") + " UTC";
const reasons: Record<string, string> = {
  spam: "Spam",
  scam: "Scam or fake listing",
  harassment: "Harassment",
  inappropriate: "Inappropriate content",
  other: "Something else",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ show?: string }>;
}) {
  await requireAdmin();
  const { show } = await searchParams;
  const resolved = show === "resolved";

  const [reports, openCount, resolvedCount, suspended] = await Promise.all([
    db.report.findMany({
      where: { resolved },
      include: {
        reporter: { select: { id: true, name: true, deletedAt: true } },
        reported: {
          select: {
            id: true,
            name: true,
            city: true,
            email: true,
            deletedAt: true,
            suspendedAt: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    db.report.count({ where: { resolved: false } }),
    db.report.count({ where: { resolved: true } }),
    db.profile.findMany({
      where: { suspendedAt: { not: null }, deletedAt: null },
      select: {
        id: true,
        name: true,
        email: true,
        city: true,
        suspendedAt: true,
      },
      orderBy: { suspendedAt: "desc" },
    }),
  ]);

  const reportedIds = [...new Set(reports.map((r) => r.reportedId))];
  const swapIds = [
    ...new Set(reports.map((r) => r.swapId).filter((s): s is string => !!s)),
  ];
  const [reportCounts, blockCounts, swaps] = await Promise.all([
    db.report.groupBy({
      by: ["reportedId"],
      where: { reportedId: { in: reportedIds } },
      _count: { _all: true },
    }),
    db.block.groupBy({
      by: ["blockedId"],
      where: { blockedId: { in: reportedIds } },
      _count: { _all: true },
    }),
    db.swapRequest.findMany({
      where: { id: { in: swapIds } },
      include: {
        offered: { select: { title: true } },
        requested: { select: { title: true } },
        messages: {
          include: { sender: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 30,
        },
      },
    }),
  ]);
  const reportsAgainst = new Map(
    reportCounts.map((c) => [c.reportedId, c._count._all]),
  );
  const blockedBy = new Map(
    blockCounts.map((c) => [c.blockedId, c._count._all]),
  );
  const swapById = new Map(swaps.map((s) => [s.id, s]));

  const tab = (active: boolean) =>
    `rounded-full px-4 py-1.5 text-sm font-medium ${active ? "bg-emerald-700 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`;

  return (
    <>
      <div className="space-y-2">
        <p className="text-sm">
          <Link href="/admin" className="text-emerald-700 hover:underline">
            ← Statistics
          </Link>
        </p>
        <h1 className="page-title">Reports</h1>
        <p className="text-gray-600">
          Review what members report. Suspending someone hides their books,
          cancels their open swaps and stops them using the site.
        </p>
      </div>

      <div className="flex gap-2">
        <Link href="/admin/reports" className={tab(!resolved)}>
          Open ({openCount})
        </Link>
        <Link href="/admin/reports?show=resolved" className={tab(resolved)}>
          Resolved ({resolvedCount})
        </Link>
      </div>

      {reports.length === 0 && (
        <p className="card py-10 text-center text-gray-600">
          {resolved
            ? "No resolved reports."
            : "No open reports. Nice and quiet."}
        </p>
      )}

      <div className="space-y-4">
        {reports.map((r) => {
          const swap = r.swapId ? swapById.get(r.swapId) : undefined;
          const messages = swap ? [...swap.messages].reverse() : [];
          return (
            <article key={r.id} className="card">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge bg-rose-100 text-rose-800">
                  {reasons[r.reason] ?? r.reason}
                </span>
                <span className="muted">{when(r.createdAt)}</span>
                {r.reported.suspendedAt && (
                  <span className="badge bg-gray-800 text-white">
                    Suspended
                  </span>
                )}
                {r.reported.deletedAt && (
                  <span className="badge bg-gray-200 text-gray-700">
                    Account deleted
                  </span>
                )}
              </div>

              <p>
                <b>{r.reporter.name}</b> reported <b>{r.reported.name}</b>
                {r.reported.city ? (
                  <span className="text-gray-500"> · {r.reported.city}</span>
                ) : null}
              </p>
              {r.details ? (
                <p className="whitespace-pre-wrap rounded-xl bg-white px-4 py-3 text-gray-700">
                  {r.details}
                </p>
              ) : (
                <p className="muted">No details given.</p>
              )}

              <p className="muted">
                {reportsAgainst.get(r.reportedId) ?? 0} report(s) against this
                person · blocked by {blockedBy.get(r.reportedId) ?? 0} member(s)
                {!r.reported.deletedAt && <> · {r.reported.email}</>}
              </p>

              {swap && (
                <details className="text-sm">
                  <summary className="cursor-pointer text-emerald-700">
                    Swap: {swap.offered.title} ⇄ {swap.requested.title} (
                    {messages.length} message{messages.length === 1 ? "" : "s"})
                  </summary>
                  <div className="mt-2 space-y-2 rounded-xl bg-white p-3">
                    {messages.length === 0 && (
                      <p className="muted">No messages.</p>
                    )}
                    {messages.map((m) => (
                      <p key={m.id}>
                        <b>{m.sender.name}</b>{" "}
                        <span className="text-gray-500">
                          {when(m.createdAt)}
                        </span>
                        <br />
                        <span className="whitespace-pre-wrap break-words">
                          {m.body}
                        </span>
                      </p>
                    ))}
                  </div>
                </details>
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-gray-200 pt-3">
                <form action={setReportResolved}>
                  <input type="hidden" name="id" value={r.id} />
                  <input
                    type="hidden"
                    name="resolved"
                    value={r.resolved ? "false" : "true"}
                  />
                  <button className="btn-outline">
                    {r.resolved ? "Reopen" : "Mark resolved"}
                  </button>
                </form>
                {!r.reported.deletedAt &&
                  (r.reported.suspendedAt ? (
                    <form action={unsuspendUser}>
                      <input type="hidden" name="userId" value={r.reportedId} />
                      <button className="btn-outline">
                        Unsuspend {r.reported.name}
                      </button>
                    </form>
                  ) : (
                    <form action={suspendUser}>
                      <input type="hidden" name="userId" value={r.reportedId} />
                      <input type="hidden" name="reportId" value={r.id} />
                      <button className="bg-red-700 hover:bg-red-800">
                        Suspend {r.reported.name}
                      </button>
                    </form>
                  ))}
                {!r.reported.deletedAt && !r.reported.suspendedAt && (
                  <Link
                    href={`/users/${r.reportedId}`}
                    className="text-sm underline"
                  >
                    View profile
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <section className="space-y-3 pt-4">
        <h2 className="font-serif text-2xl">
          Suspended members ({suspended.length})
        </h2>
        {suspended.length === 0 && (
          <p className="muted">Nobody is suspended.</p>
        )}
        {suspended.map((u) => (
          <div
            key={u.id}
            className="card flex flex-wrap items-center justify-between gap-3"
          >
            <p>
              <span className="font-medium">{u.name}</span>{" "}
              <span className="text-gray-500">
                · {u.city} · {u.email} · since{" "}
                {u.suspendedAt ? when(u.suspendedAt) : ""}
              </span>
            </p>
            <form action={unsuspendUser}>
              <input type="hidden" name="userId" value={u.id} />
              <button className="btn-outline">Unsuspend</button>
            </form>
          </div>
        ))}
      </section>
    </>
  );
}
