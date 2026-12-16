import Link from "next/link";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import { updateSwap, sendMessage, rateSwap } from "@/lib/actions";
import { releaseStaleSwaps, autoCancelDate } from "@/lib/swaps";
import { bookImage } from "@/lib/ratings";
import Notice from "@/components/notice";
import SafetyMenu from "@/components/safety-menu";
import BookCover from "@/components/book-cover";
import StatusBadge from "@/components/status-badge";

const when = (d: Date) =>
  d.toISOString().slice(0, 16).replace("T", " ") + " UTC";
const day = (d: Date) => d.toISOString().slice(0, 10);

function Act({
  id,
  action,
  label,
  className,
}: {
  id: string;
  action: string;
  label: string;
  className?: string;
}) {
  return (
    <form action={updateSwap}>
      <input type="hidden" name="id" value={id} />
      <button name="action" value={action} className={className}>
        {label}
      </button>
    </form>
  );
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { notice } = await searchParams;
  const me = await requireUserId();
  await releaseStaleSwaps();
  const swaps = await db.swapRequest.findMany({
    where: { OR: [{ requesterId: me }, { requested: { ownerId: me } }] },
    include: {
      offered: true,
      requested: { include: { owner: true } },
      requester: true,
      messages: {
        include: { sender: { select: { name: true } } },
        orderBy: { createdAt: "asc" },
      },
      ratings: true,
    },
    orderBy: { createdAt: "desc" },
  });
  const active = swaps.filter(
    (s) => s.status === "PENDING" || s.status === "ACCEPTED",
  );
  const finished = swaps.filter(
    (s) => s.status !== "PENDING" && s.status !== "ACCEPTED",
  );

  function renderSwap(s: (typeof swaps)[number]) {
    const owner = s.requested.ownerId === me;
    const other = owner ? s.requester : s.requested.owner;
    const otherLink = other.deletedAt ? (
      <span className="font-medium">{other.name}</span>
    ) : (
      <Link href={`/users/${other.id}`} className="font-medium underline">
        {other.name}
      </Link>
    );
    const canChat = ["PENDING", "ACCEPTED", "COMPLETED"].includes(s.status);
    const mine = s.ratings.find((r) => r.raterId === me);
    const theirs = s.ratings.find((r) => r.raterId !== me);
    const iConfirmed = owner ? s.ownerConfirmed : s.requesterConfirmed;
    const theyConfirmed = owner ? s.requesterConfirmed : s.ownerConfirmed;
    return (
      <article key={s.id} className="card">
        <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
          <div className="flex shrink-0 items-center gap-2">
            <BookCover
              title={s.offered.title}
              src={bookImage(s.offered)}
              className="h-20 w-14"
              compact
            />
            <span aria-hidden className="text-xl text-gray-400">
              ⇄
            </span>
            <BookCover
              title={s.requested.title}
              src={bookImage(s.requested)}
              className="h-20 w-14"
              compact
            />
          </div>
          <div className="order-last basis-full space-y-1 sm:order-none sm:min-w-0 sm:flex-1 sm:basis-0">
            {owner ? (
              <p>
                {otherLink} offers <b>{s.offered.title}</b> for your{" "}
                <b>{s.requested.title}</b>
              </p>
            ) : (
              <p>
                You offered <b>{s.offered.title}</b> for{" "}
                <b>{s.requested.title}</b> (owned by {otherLink})
              </p>
            )}
          </div>
          <span className="ml-auto sm:ml-0">
            <StatusBadge status={s.status} />
          </span>
        </div>

        {s.status === "PENDING" && (
          <div className="flex gap-2">
            {owner ? (
              <>
                <Act id={s.id} action="accept" label="Accept" />
                <Act
                  id={s.id}
                  action="decline"
                  label="Decline"
                  className="btn-outline"
                />
              </>
            ) : (
              <Act
                id={s.id}
                action="cancel"
                label="Cancel request"
                className="btn-outline"
              />
            )}
          </div>
        )}

        {s.status === "ACCEPTED" && (
          <div className="space-y-3 rounded-xl bg-white p-4 text-sm">
            <p className="text-gray-700">
              Use the chat below to arrange the handover. Once you have your
              book, confirm it here. The swap completes when both of you
              confirm.
            </p>
            <p>
              <span
                className={iConfirmed ? "font-medium text-emerald-700" : ""}
              >
                {iConfirmed
                  ? "✓ You confirmed you received your book."
                  : "You haven't confirmed yet."}
              </span>{" "}
              <span
                className={
                  theyConfirmed
                    ? "font-medium text-emerald-700"
                    : "text-gray-600"
                }
              >
                {theyConfirmed
                  ? `✓ ${other.name} confirmed.`
                  : `Waiting for ${other.name} to confirm.`}
              </span>
            </p>
            <p className="text-gray-500">
              If nothing happens, this swap is cancelled automatically on{" "}
              {day(autoCancelDate(s))} and both books become available again.
            </p>
            <div className="flex flex-wrap items-start gap-3">
              {!iConfirmed && (
                <Act id={s.id} action="confirm" label="I received my book" />
              )}
              <details>
                <summary className="cursor-pointer py-2 text-gray-600 hover:text-gray-900">
                  Cancel swap
                </summary>
                <div className="mt-2 flex items-center gap-2">
                  <span>Cancel and free both books?</span>
                  <Act
                    id={s.id}
                    action="cancel"
                    label="Yes, cancel"
                    className="bg-red-700 hover:bg-red-800"
                  />
                </div>
              </details>
            </div>
          </div>
        )}

        {s.status === "COMPLETED" && (
          <div className="space-y-2 rounded-xl bg-white p-4 text-sm">
            {mine ? (
              <p>
                You rated {other.name}:{" "}
                <span className="text-amber-500">
                  {"★".repeat(mine.score)}
                  {"☆".repeat(5 - mine.score)}
                </span>
                {mine.comment ? ` “${mine.comment}”` : ""}
              </p>
            ) : (
              <form action={rateSwap} className="flex flex-wrap gap-2">
                <input type="hidden" name="swapId" value={s.id} />
                <select name="score" defaultValue="5" aria-label="Rating">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} ★
                    </option>
                  ))}
                </select>
                <input
                  name="comment"
                  placeholder={`How was swapping with ${other.name}?`}
                  maxLength={500}
                  className="min-w-0 flex-1"
                />
                <button>Rate</button>
              </form>
            )}
            {theirs && (
              <p>
                {other.name} rated you:{" "}
                <span className="text-amber-500">
                  {"★".repeat(theirs.score)}
                  {"☆".repeat(5 - theirs.score)}
                </span>
                {theirs.comment ? ` “${theirs.comment}”` : ""}
              </p>
            )}
          </div>
        )}

        {(s.messages.length > 0 || canChat) && (
          <div className="space-y-2 border-t border-gray-200 pt-3">
            {s.messages.map((m) => (
              <div
                key={m.id}
                className={`w-fit max-w-[85%] rounded-2xl px-3 py-2 text-sm ${m.senderId === me ? "ml-auto bg-emerald-100" : "bg-white"}`}
              >
                <p className="text-xs text-gray-500">
                  <b className="text-gray-700">
                    {m.senderId === me ? "You" : m.sender.name}
                  </b>{" "}
                  · {when(m.createdAt)}
                </p>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
              </div>
            ))}
            {canChat && (
              <form action={sendMessage} className="flex gap-2">
                <input type="hidden" name="swapId" value={s.id} />
                <input
                  name="body"
                  placeholder="Write a message"
                  aria-label="Message"
                  maxLength={1000}
                  required
                  className="min-w-0 flex-1"
                />
                <button>Send</button>
              </form>
            )}
          </div>
        )}

        <SafetyMenu userId={other.id} swapId={s.id} returnTo="/swaps" />
      </article>
    );
  }

  return (
    <>
      <Notice code={notice} />
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-2">
          <h1 className="page-title">Swaps</h1>
          <p className="text-gray-600">
            Requests you sent and received, with a chat for each one.
          </p>
        </div>
        <Link href="/blocked" className="text-sm text-gray-500 underline">
          Blocked people
        </Link>
      </div>

      {swaps.length === 0 && (
        <div className="card space-y-2 py-10 text-center">
          <p className="font-serif text-xl">No swaps yet</p>
          <p className="text-gray-600">
            Find a book you like and offer one of yours.
          </p>
          <Link href="/books" className="btn">
            Browse books
          </Link>
        </div>
      )}

      {active.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl">Active ({active.length})</h2>
          {active.map(renderSwap)}
        </section>
      )}
      {finished.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl">Finished ({finished.length})</h2>
          {finished.map(renderSwap)}
        </section>
      )}
    </>
  );
}
