import Link from "next/link";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import { updateSwap, sendMessage, rateSwap } from "@/lib/actions";
import { releaseStaleSwaps, autoCancelDate } from "@/lib/swaps";
import Notice from "@/components/notice";
import SafetyMenu from "@/components/safety-menu";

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
  return (
    <>
      <Notice code={notice} />
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold">Swaps</h1>
        <Link href="/blocked" className="text-sm text-gray-500 underline">
          Blocked people
        </Link>
      </div>
      {swaps.length === 0 && <p>No swap requests yet.</p>}
      {swaps.map((s) => {
        const owner = s.requested.ownerId === me;
        const other = owner ? s.requester : s.requested.owner;
        const otherLink = (
          <Link href={`/users/${other.id}`} className="underline">
            {other.name}
          </Link>
        );
        const canChat = ["PENDING", "ACCEPTED", "COMPLETED"].includes(s.status);
        const mine = s.ratings.find((r) => r.raterId === me);
        const theirs = s.ratings.find((r) => r.raterId !== me);
        const iConfirmed = owner ? s.ownerConfirmed : s.requesterConfirmed;
        const theyConfirmed = owner ? s.requesterConfirmed : s.ownerConfirmed;
        return (
          <div key={s.id} className="card">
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
            <p>Status: {s.status.toLowerCase()}</p>

            {s.status === "PENDING" && (
              <div className="flex gap-2">
                {owner ? (
                  <>
                    <Act id={s.id} action="accept" label="Accept" />
                    <Act id={s.id} action="decline" label="Decline" />
                  </>
                ) : (
                  <Act id={s.id} action="cancel" label="Cancel request" />
                )}
              </div>
            )}

            {s.status === "ACCEPTED" && (
              <div className="space-y-2">
                <p className="text-sm text-gray-700">
                  Use the chat below to arrange the handover. Once you have your
                  book, confirm it here. The swap completes when both of you
                  confirm.
                </p>
                <p className="text-sm">
                  {iConfirmed
                    ? "You confirmed you received your book."
                    : "You haven't confirmed yet."}{" "}
                  {theyConfirmed
                    ? `${other.name} confirmed.`
                    : `Waiting for ${other.name} to confirm.`}
                </p>
                <p className="text-sm text-gray-500">
                  If nothing happens, this swap is cancelled automatically on{" "}
                  {day(autoCancelDate(s))} and both books become available
                  again.
                </p>
                <div className="flex flex-wrap items-start gap-2">
                  {!iConfirmed && (
                    <Act
                      id={s.id}
                      action="confirm"
                      label="I received my book"
                    />
                  )}
                  <details>
                    <summary className="cursor-pointer text-sm text-gray-600">
                      Cancel swap
                    </summary>
                    <div className="mt-2 flex items-center gap-2 text-sm">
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
              <div className="space-y-1">
                {mine ? (
                  <p>
                    You rated {other.name}: {"★".repeat(mine.score)}
                    {"☆".repeat(5 - mine.score)}
                    {mine.comment ? ` "${mine.comment}"` : ""}
                  </p>
                ) : (
                  <form action={rateSwap} className="flex flex-wrap gap-2">
                    <input type="hidden" name="swapId" value={s.id} />
                    <select name="score" defaultValue="5">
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
                      className="flex-1"
                    />
                    <button>Rate</button>
                  </form>
                )}
                {theirs && (
                  <p>
                    {other.name} rated you: {"★".repeat(theirs.score)}
                    {"☆".repeat(5 - theirs.score)}
                    {theirs.comment ? ` "${theirs.comment}"` : ""}
                  </p>
                )}
              </div>
            )}

            {(s.messages.length > 0 || canChat) && (
              <div className="border-t pt-2 space-y-2">
                {s.messages.map((m) => (
                  <p key={m.id} className="text-sm">
                    <b>{m.sender.name}</b>{" "}
                    <span className="text-gray-500">{when(m.createdAt)}</span>
                    <br />
                    {m.body}
                  </p>
                ))}
                {canChat && (
                  <form action={sendMessage} className="flex gap-2">
                    <input type="hidden" name="swapId" value={s.id} />
                    <input
                      name="body"
                      placeholder="Write a message"
                      maxLength={1000}
                      required
                      className="flex-1"
                    />
                    <button>Send</button>
                  </form>
                )}
              </div>
            )}

            <SafetyMenu userId={other.id} swapId={s.id} returnTo="/swaps" />
          </div>
        );
      })}
    </>
  );
}
