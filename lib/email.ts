import { after } from "next/server";
import { db } from "@/lib/db";

type Event =
  | "requested"
  | "accepted"
  | "declined"
  | "cancelled"
  | "confirmed"
  | "completed";

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

async function send(to: string, subject: string, html: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return; // email is optional: skipped when not configured
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, html }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error("Resend error", r.status, await r.text());
  } catch (e) {
    console.error("Email failed", e);
  }
}

type Person = { id: string; name: string; email: string };

// Sends a swap notification after the response has been returned. Never throws.
// actorId is the person who triggered the event; they never get an email about their own action.
export function notifySwap(swapId: string, event: Event, actorId?: string) {
  after(async () => {
    try {
      const s = await db.swapRequest.findUnique({
        where: { id: swapId },
        include: {
          requester: true,
          offered: true,
          requested: { include: { owner: true } },
        },
      });
      if (!s) return;
      const owner: Person = s.requested.owner;
      const requester: Person = s.requester;
      const offered = esc(s.offered.title);
      const wanted = esc(s.requested.title);
      const base = (process.env.APP_URL ?? "").replace(/\/$/, "");
      const link = base
        ? `<p><a href="${base}/swaps">Open your swaps</a></p>`
        : "";
      const other = actorId === owner.id ? requester : owner; // the person who did not act
      const actor = other === owner ? requester : owner;

      const mails: { to: Person; subject: string; body: string }[] = [];
      switch (event) {
        case "requested":
          mails.push({
            to: owner,
            subject: "New swap request on BookSwap",
            body: `${esc(requester.name)} would like to swap <b>${offered}</b> for your <b>${wanted}</b>.`,
          });
          break;
        case "accepted":
          mails.push({
            to: requester,
            subject: "Your swap request was accepted",
            body: `${esc(owner.name)} accepted your offer of <b>${offered}</b> for <b>${wanted}</b>. Open the swap to arrange the handover in the chat.`,
          });
          break;
        case "declined":
          mails.push({
            to: requester,
            subject: "Your swap request was declined",
            body: `${esc(owner.name)} declined your offer of <b>${offered}</b> for <b>${wanted}</b>.`,
          });
          break;
        case "cancelled":
          mails.push({
            to: other,
            subject: "A swap was cancelled",
            body: `${esc(actor.name)} cancelled the swap of <b>${offered}</b> for <b>${wanted}</b>.`,
          });
          break;
        case "confirmed":
          mails.push({
            to: other,
            subject: "Please confirm your swap",
            body: `${esc(actor.name)} confirmed they received their book in the swap of <b>${offered}</b> for <b>${wanted}</b>. Please confirm once you have received yours.`,
          });
          break;
        case "completed":
          for (const [to, partner] of [
            [requester, owner],
            [owner, requester],
          ] as const)
            mails.push({
              to,
              subject: "Your swap is complete",
              body: `Your swap of <b>${offered}</b> for <b>${wanted}</b> is complete. You can now rate ${esc(partner.name)}.`,
            });
          break;
      }
      for (const m of mails)
        await send(
          m.to.email,
          m.subject,
          `<p>Hi ${esc(m.to.name)},</p><p>${m.body}</p>${link}`,
        );
    } catch (e) {
      console.error("notifySwap failed", e);
    }
  });
}

// Tells the other people in open swaps that a member closed their account.
// The data is captured before deletion, so nothing is read from the database afterwards.
export function notifyAccountClosed(
  items: {
    to: { name: string; email: string };
    offered: string;
    requested: string;
  }[],
) {
  if (!items.length) return;
  after(async () => {
    try {
      const base = (process.env.APP_URL ?? "").replace(/\/$/, "");
      const link = base
        ? `<p><a href="${base}/swaps">Open your swaps</a></p>`
        : "";
      for (const i of items)
        await send(
          i.to.email,
          "A swap was cancelled",
          `<p>Hi ${esc(i.to.name)},</p><p>The other person closed their BookSwap account, so the swap of <b>${esc(i.offered)}</b> for <b>${esc(i.requested)}</b> was cancelled. Your book is available for swaps again.</p>${link}`,
        );
    } catch (e) {
      console.error("notifyAccountClosed failed", e);
    }
  });
}

// Tells the site admin (ADMIN_EMAIL) about a new report. Reports are always stored in the database too.
export function notifyReport(reportId: string) {
  after(async () => {
    try {
      const to = process.env.ADMIN_EMAIL;
      if (!to) return;
      const r = await db.report.findUnique({
        where: { id: reportId },
        include: { reporter: true, reported: true },
      });
      if (!r) return;
      await send(
        to,
        `BookSwap report: ${r.reason}`,
        `<p><b>${esc(r.reporter.name)}</b> (${esc(r.reporter.email)}) reported <b>${esc(r.reported.name)}</b> (${esc(r.reported.email)}, id ${esc(r.reportedId)}).</p>` +
          `<p>Reason: ${esc(r.reason)}${r.swapId ? ` · swap ${esc(r.swapId)}` : ""}</p>` +
          (r.details ? `<p>${esc(r.details)}</p>` : ""),
      );
    } catch (e) {
      console.error("notifyReport failed", e);
    }
  });
}
