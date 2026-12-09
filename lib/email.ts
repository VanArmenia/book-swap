import { after } from "next/server";
import { db } from "@/lib/db";

type Event = "requested" | "accepted" | "declined" | "cancelled" | "completed";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

async function send(to: string, subject: string, html: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return; // email is optional: skipped when not configured
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, html }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error("Resend error", r.status, await r.text());
  } catch (e) {
    console.error("Email failed", e);
  }
}

// Sends a swap notification after the response has been returned. Never throws.
export function notifySwap(swapId: string, event: Event) {
  after(async () => {
    try {
      const s = await db.swapRequest.findUnique({
        where: { id: swapId },
        include: { requester: true, offered: true, requested: { include: { owner: true } } },
      });
      if (!s) return;
      const owner = s.requested.owner;
      const requester = s.requester;
      const offered = esc(s.offered.title);
      const wanted = esc(s.requested.title);
      const base = (process.env.APP_URL ?? "").replace(/\/$/, "");
      const link = base ? `<p><a href="${base}/swaps">Open your swaps</a></p>` : "";

      const m: Record<Event, { to: typeof owner; subject: string; body: string }> = {
        requested: {
          to: owner,
          subject: "New swap request on BookSwap",
          body: `${esc(requester.name)} would like to swap <b>${offered}</b> for your <b>${wanted}</b>.`,
        },
        accepted: {
          to: requester,
          subject: "Your swap request was accepted",
          body: `${esc(owner.name)} accepted your offer of <b>${offered}</b> for <b>${wanted}</b>. Open the swap to arrange the handover.`,
        },
        declined: {
          to: requester,
          subject: "Your swap request was declined",
          body: `${esc(owner.name)} declined your offer of <b>${offered}</b> for <b>${wanted}</b>.`,
        },
        cancelled: {
          to: owner,
          subject: "A swap request was cancelled",
          body: `${esc(requester.name)} cancelled the request to swap <b>${offered}</b> for your <b>${wanted}</b>.`,
        },
        completed: {
          to: requester,
          subject: "Your swap is complete",
          body: `Your swap of <b>${offered}</b> for <b>${wanted}</b> is marked complete. You can now rate ${esc(owner.name)}.`,
        },
      };
      const n = m[event];
      await send(n.to.email, n.subject, `<p>Hi ${esc(n.to.name)},</p><p>${n.body}</p>${link}`);
    } catch (e) {
      console.error("notifySwap failed", e);
    }
  });
}
