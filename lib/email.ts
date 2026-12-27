import { after } from "next/server";
import { db } from "@/lib/db";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/lib/i18n/config";
import type { MessageKey } from "@/lib/i18n/types";
import { makeT } from "@/lib/i18n/translate";
import { dictionaries } from "@/lib/i18n/messages";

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

async function send(to: string | string[], subject: string, html: string) {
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

type Person = {
  id: string;
  name: string;
  email: string;
  locale?: string | null;
};

// Text in the recipient's own language (falls back to English). after() has no request, so the language comes from the member's saved setting.
const tFor = (locale?: string | null) => {
  const l: Locale = locale && isLocale(locale) ? locale : DEFAULT_LOCALE;
  return makeT(l, dictionaries[l]);
};
const wrap = (
  t: ReturnType<typeof tFor>,
  name: string,
  body: string,
  base: string,
) =>
  `<p>${t("mail.greeting", { name: esc(name) })}</p><p>${body}</p>${base ? `<p><a href="${base}/swaps">${t("mail.openSwaps")}</a></p>` : ""}`;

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
      const other = actorId === owner.id ? requester : owner; // the person who did not act
      const actor = other === owner ? requester : owner;

      const mails: { to: Person; kind: Event | "closed"; name: string }[] = [];
      switch (event) {
        case "requested":
          mails.push({ to: owner, kind: event, name: requester.name });
          break;
        case "accepted":
          mails.push({ to: requester, kind: event, name: owner.name });
          break;
        case "declined":
          mails.push({ to: requester, kind: event, name: owner.name });
          break;
        case "cancelled":
        case "confirmed":
          mails.push({ to: other, kind: event, name: actor.name });
          break;
        case "completed":
          mails.push(
            { to: requester, kind: event, name: owner.name },
            { to: owner, kind: event, name: requester.name },
          );
          break;
      }
      for (const m of mails) {
        const t = tFor(m.to.locale);
        const vars = { name: esc(m.name), offered, wanted };
        await send(
          m.to.email,
          t(`mail.${m.kind}.subject` as MessageKey),
          wrap(
            t,
            m.to.name,
            t(`mail.${m.kind}.body` as MessageKey, vars),
            base,
          ),
        );
      }
    } catch (e) {
      console.error("notifySwap failed", e);
    }
  });
}

// Tells the other people in open swaps that a member closed their account.
// The data is captured before deletion, so nothing is read from the database afterwards.
export function notifyAccountClosed(
  items: {
    to: { name: string; email: string; locale?: string | null };
    offered: string;
    requested: string;
  }[],
) {
  if (!items.length) return;
  after(async () => {
    try {
      const base = (process.env.APP_URL ?? "").replace(/\/$/, "");
      for (const i of items) {
        const t = tFor(i.to.locale);
        await send(
          i.to.email,
          t("mail.closed.subject"),
          wrap(
            t,
            i.to.name,
            t("mail.closed.body", {
              offered: esc(i.offered),
              wanted: esc(i.requested),
            }),
            base,
          ),
        );
      }
    } catch (e) {
      console.error("notifyAccountClosed failed", e);
    }
  });
}

// Tells the site admin (ADMIN_EMAIL) about a new report. Reports are always stored in the database too.
export function notifyReport(reportId: string) {
  after(async () => {
    try {
      const to = (process.env.ADMIN_EMAIL ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (!to.length) return;
      const base = (process.env.APP_URL ?? "").replace(/\/$/, "");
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
          (r.details ? `<p>${esc(r.details)}</p>` : "") +
          (base
            ? `<p><a href="${base}/admin/reports">Open the reports page</a></p>`
            : ""),
      );
    } catch (e) {
      console.error("notifyReport failed", e);
    }
  });
}
