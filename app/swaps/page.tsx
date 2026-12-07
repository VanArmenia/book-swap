import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import { updateSwap, sendMessage, rateSwap } from "@/lib/actions";

const when = (d: Date) => d.toISOString().slice(0, 16).replace("T", " ") + " UTC";

export default async function Page() {
  const me = await requireUserId();
  const swaps = await db.swapRequest.findMany({
    where: { OR: [{ requesterId: me }, { requested: { ownerId: me } }] },
    include: {
      offered: true, requested: { include: { owner: true } }, requester: true,
      messages: { include: { sender: { select: { name: true } } }, orderBy: { createdAt: "asc" } },
      ratings: true,
    },
    orderBy: { createdAt: "desc" },
  });
  return (<>
    <h1 className="text-2xl font-bold">Swaps</h1>
    {swaps.length === 0 && <p>No swap requests yet.</p>}
    {swaps.map((s) => {
      const owner = s.requested.ownerId === me;
      const actions = s.status === "PENDING" ? (owner ? ["accept", "decline"] : ["cancel"]) : s.status === "ACCEPTED" && owner ? ["complete"] : [];
      const other = owner ? s.requester : s.requested.owner;
      const canChat = ["PENDING", "ACCEPTED", "COMPLETED"].includes(s.status);
      const mine = s.ratings.find((r) => r.raterId === me);
      const theirs = s.ratings.find((r) => r.raterId !== me);
      return (
        <div key={s.id} className="card">
          <p><b>{s.requester.name}</b> offers <b>{s.offered.title}</b> for <b>{s.requested.title}</b></p>
          <p>Status: {s.status.toLowerCase()}</p>
          {(s.status === "ACCEPTED" || s.status === "COMPLETED") && <p>Contact: {other.email}</p>}
          <div className="flex gap-2">
            {actions.map((a) => (
              <form key={a} action={updateSwap}><input type="hidden" name="id" value={s.id} /><button name="action" value={a} className="capitalize">{a}</button></form>
            ))}
          </div>

          {s.status === "COMPLETED" && (
            <div className="space-y-1">
              {mine ? <p>You rated {other.name}: {"★".repeat(mine.score)}{"☆".repeat(5 - mine.score)}{mine.comment ? ` "${mine.comment}"` : ""}</p> : (
                <form action={rateSwap} className="flex flex-wrap gap-2">
                  <input type="hidden" name="swapId" value={s.id} />
                  <select name="score" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}</select>
                  <input name="comment" placeholder={`How was swapping with ${other.name}?`} maxLength={500} className="flex-1" />
                  <button>Rate</button>
                </form>
              )}
              {theirs && <p>{other.name} rated you: {"★".repeat(theirs.score)}{"☆".repeat(5 - theirs.score)}{theirs.comment ? ` "${theirs.comment}"` : ""}</p>}
            </div>
          )}

          {(s.messages.length > 0 || canChat) && (
            <div className="border-t pt-2 space-y-2">
              {s.messages.map((m) => (
                <p key={m.id} className="text-sm"><b>{m.sender.name}</b> <span className="text-gray-500">{when(m.createdAt)}</span><br />{m.body}</p>
              ))}
              {canChat && (
                <form action={sendMessage} className="flex gap-2">
                  <input type="hidden" name="swapId" value={s.id} />
                  <input name="body" placeholder="Write a message" maxLength={1000} required className="flex-1" />
                  <button>Send</button>
                </form>
              )}
            </div>
          )}
        </div>
      );
    })}
  </>);
}
