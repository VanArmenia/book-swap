"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { requireUser, requireUserId } from "@/lib/session";
import { notifySwap, notifyReport, notifyAccountClosed } from "@/lib/email";
import { isBlockedBetween } from "@/lib/blocks";
import { cancelOpenSwap } from "@/lib/swaps";
import { requireAdmin } from "@/lib/admin";
import { normalizeCity } from "@/lib/city";
import { GENRES, LANGUAGES } from "@/lib/book-meta";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/server";
import { getUser } from "@/lib/session";

// Abuse limits
const MAX_BOOKS = 100;
const MAX_PENDING_REQUESTS = 10;
const MAX_PENDING_PER_OWNER = 3;
const MAX_REQUESTS_PER_DAY = 20;
const MAX_MESSAGES_PER_10_MIN = 20;
const MAX_REPORTS_PER_DAY = 5;
const MAX_WISHES = 20;
const DAY = 24 * 60 * 60 * 1000;

// Only these pages may be returned to after block/report
const safePath = (p: unknown) =>
  typeof p === "string" && /^\/(swaps|blocked|books|users\/[\w-]+)$/.test(p)
    ? p
    : "/swaps";

const text = z.string().trim().min(1).max(200);
const data = (f: FormData) => Object.fromEntries(f);

export async function register(f: FormData) {
  const p = z
    .object({
      name: text,
      city: text.transform(normalizeCity),
      email: z.string().trim().toLowerCase().email(),
      password: z.string().min(8).max(72),
    })
    .safeParse(data(f));
  if (!p.success) redirect("/register?error=check_details");
  const { name, city, email, password } = p.data;
  const res = await auth.signUp.email({ name, email, password });
  if (res.error || !res.data?.user)
    redirect(
      `/register?error=${encodeURIComponent(res.error?.message || "signup_failed")}`,
    );
  const { id } = res.data.user;
  await db.profile.upsert({
    where: { id },
    create: { id, name, email, city, locale: await getLocale() },
    update: { name, city },
  });
  redirect("/books");
}

export async function login(f: FormData) {
  const { error } = await auth.signIn.email({
    email: String(f.get("email")),
    password: String(f.get("password")),
  });
  if (error)
    redirect(
      `/login?error=${encodeURIComponent(error.message || "signin_failed")}`,
    );
  // Keep the saved email language in step with what the member is using now
  const me = await getUser();
  if (me)
    await db.profile.updateMany({
      where: { id: me.id },
      data: { locale: await getLocale() },
    });
  redirect("/books");
}

export async function logout() {
  await auth.signOut();
  redirect("/");
}

export async function saveProfile(f: FormData) {
  const user = await requireUser();
  const p = z
    .object({
      name: text,
      city: text.transform(normalizeCity),
      bio: z.string().trim().max(500),
    })
    .parse({
      name: f.get("name") ?? user.name,
      city: f.get("city"),
      bio: f.get("bio") ?? "",
    });
  const bio = p.bio || null;
  const existing = await db.profile.findUnique({
    where: { id: user.id },
    select: { id: true },
  });
  await db.profile.upsert({
    where: { id: user.id },
    create: {
      id: user.id,
      email: user.email,
      name: p.name,
      city: p.city,
      bio,
      locale: await getLocale(),
    },
    update: { name: p.name, city: p.city, bio },
  });
  revalidatePath("/profile");
  // First-time setup continues to the shelf; later edits stay on the page
  redirect(existing ? "/profile?notice=saved" : "/my-books");
}

const bookSchema = z.object({
  title: text,
  author: text,
  isbn: z.string().trim().max(20).optional(),
  condition: z.enum(["New", "Good", "Worn"]),
  language: z.union([z.literal(""), z.enum(LANGUAGES)]).optional(),
  genre: z.union([z.literal(""), z.enum(GENRES)]).optional(),
  edition: z.string().trim().max(100).optional(),
  coverUrl: z
    .union([
      z.literal(""),
      z.string().url().startsWith("https://covers.openlibrary.org/"),
    ])
    .optional(),
});

function imageMime(b: Uint8Array) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47)
    return "image/png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45)
    return "image/webp";
  return null;
}

export async function saveBook(
  f: FormData,
): Promise<{ error?: string } | void> {
  const ownerId = await requireUserId();
  const { coverUrl, language, genre, edition, ...fields } = bookSchema.parse(
    data(f),
  );
  const book = {
    ...fields,
    coverUrl: coverUrl || null,
    language: language || null,
    genre: genre || null,
    edition: edition || null,
  };

  let photo: { data: Uint8Array<ArrayBuffer>; mime: string } | null = null;
  const file = f.get("photo");
  if (file instanceof File && file.size > 0) {
    if (file.size > 1_000_000) return { error: "photo_large" };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mime = imageMime(bytes);
    if (!mime) return { error: "photo_type" };
    photo = { data: bytes, mime };
  }

  let bookId = String(f.get("id") ?? "");
  if (bookId) {
    const r = await db.book.updateMany({
      where: { id: bookId, ownerId, status: "AVAILABLE" },
      data: book,
    });
    if (!r.count) return;
  } else {
    if ((await db.book.count({ where: { ownerId } })) >= MAX_BOOKS)
      return { error: "limit_books" };
    bookId = (await db.book.create({ data: { ...book, ownerId } })).id;
  }
  if (photo) {
    await db.$transaction([
      db.bookPhoto.upsert({
        where: { bookId },
        create: { bookId, ...photo },
        update: photo,
      }),
      db.book.update({ where: { id: bookId }, data: { hasPhoto: true } }),
    ]);
  }
  revalidatePath("/my-books");
}

export async function deleteBook(f: FormData) {
  const ownerId = await requireUserId();
  // Books with swap history are kept
  await db.book.deleteMany({
    where: {
      id: String(f.get("id")),
      ownerId,
      status: "AVAILABLE",
      offeredIn: { none: {} },
      requestedIn: { none: {} },
    },
  });
  revalidatePath("/my-books");
}

export async function requestSwap(f: FormData) {
  const userId = await requireUserId();
  const offeredId = String(f.get("offeredId"));
  const requestedId = String(f.get("requestedId"));
  const [offered, requested] = await Promise.all([
    db.book.findFirst({
      where: { id: offeredId, ownerId: userId, status: "AVAILABLE" },
    }),
    db.book.findFirst({
      where: {
        id: requestedId,
        ownerId: { not: userId },
        status: "AVAILABLE",
        owner: { suspendedAt: null },
      },
    }),
  ]);
  if (
    !offered ||
    !requested ||
    (await isBlockedBetween(userId, requested.ownerId))
  )
    redirect("/books?notice=unavailable");

  const [pending, pendingWithOwner, today] = await Promise.all([
    db.swapRequest.count({ where: { requesterId: userId, status: "PENDING" } }),
    db.swapRequest.count({
      where: {
        requesterId: userId,
        status: "PENDING",
        requested: { ownerId: requested.ownerId },
      },
    }),
    db.swapRequest.count({
      where: {
        requesterId: userId,
        createdAt: { gt: new Date(Date.now() - DAY) },
      },
    }),
  ]);
  if (pending >= MAX_PENDING_REQUESTS) redirect("/books?notice=limit_pending");
  if (pendingWithOwner >= MAX_PENDING_PER_OWNER)
    redirect("/books?notice=limit_owner");
  if (today >= MAX_REQUESTS_PER_DAY) redirect("/books?notice=limit_daily");

  const dup = await db.swapRequest.findFirst({
    where: { offeredId, requestedId, status: "PENDING" },
  });
  if (!dup) {
    const swap = await db.swapRequest.create({
      data: { requesterId: userId, offeredId, requestedId },
    });
    notifySwap(swap.id, "requested", userId);
  }
  redirect("/swaps");
}

export async function updateSwap(f: FormData) {
  const userId = await requireUserId();
  const id = String(f.get("id"));
  const action = z
    .enum(["accept", "decline", "cancel", "confirm"])
    .parse(f.get("action"));
  const s = await db.swapRequest.findFirst({
    where: {
      id,
      OR: [{ requesterId: userId }, { requested: { ownerId: userId } }],
    },
    include: { requested: { select: { ownerId: true } } },
  });
  if (!s) redirect("/swaps?notice=unavailable");
  const isOwner = s.requested.ownerId === userId;
  const books = [s.offeredId, s.requestedId];
  type Ev = "accepted" | "declined" | "cancelled" | "confirmed" | "completed";
  let event: Ev | null = null;

  try {
    if (action === "accept" && isOwner) {
      if (await isBlockedBetween(s.requesterId, userId))
        redirect("/swaps?notice=unavailable");
      await db.$transaction(async (tx) => {
        const locked = await tx.book.updateMany({
          where: { id: { in: books }, status: "AVAILABLE" },
          data: { status: "RESERVED" },
        });
        if (locked.count !== 2) throw new Error("UNAVAILABLE");
        const won = await tx.swapRequest.updateMany({
          where: { id, status: "PENDING" },
          data: { status: "ACCEPTED", acceptedAt: new Date() },
        });
        if (won.count !== 1) throw new Error("UNAVAILABLE");
        await tx.swapRequest.updateMany({
          where: {
            id: { not: id },
            status: "PENDING",
            OR: [{ offeredId: { in: books } }, { requestedId: { in: books } }],
          },
          data: { status: "CANCELLED" },
        });
      });
      event = "accepted";
    } else if (action === "decline" && isOwner) {
      const r = await db.swapRequest.updateMany({
        where: { id, status: "PENDING" },
        data: { status: "DECLINED" },
      });
      if (r.count) event = "declined";
    } else if (action === "cancel") {
      // Either person can cancel an accepted swap; only the requester can withdraw a pending one
      const cancelled = await db.$transaction(async (tx) => {
        const accepted = await tx.swapRequest.updateMany({
          where: { id, status: "ACCEPTED" },
          data: { status: "CANCELLED" },
        });
        if (accepted.count) {
          await tx.book.updateMany({
            where: { id: { in: books }, status: "RESERVED" },
            data: { status: "AVAILABLE" },
          });
          return true;
        }
        const pending = await tx.swapRequest.updateMany({
          where: { id, status: "PENDING", requesterId: userId },
          data: { status: "CANCELLED" },
        });
        return pending.count > 0;
      });
      if (cancelled) event = "cancelled";
    } else if (action === "confirm") {
      // Each person confirms they received their book; the swap completes when both have
      const mine = isOwner
        ? { ownerConfirmed: true }
        : { requesterConfirmed: true };
      const notYet = isOwner
        ? { ownerConfirmed: false }
        : { requesterConfirmed: false };
      const first = await db.swapRequest.updateMany({
        where: { id, status: "ACCEPTED", ...notYet },
        data: mine,
      });
      const finished = await db.$transaction(async (tx) => {
        const done = await tx.swapRequest.updateMany({
          where: {
            id,
            status: "ACCEPTED",
            ownerConfirmed: true,
            requesterConfirmed: true,
          },
          data: { status: "COMPLETED", completedAt: new Date() },
        });
        if (done.count)
          await tx.book.updateMany({
            where: { id: { in: books } },
            data: { status: "SWAPPED" },
          });
        return done.count > 0;
      });
      event = finished ? "completed" : first.count ? "confirmed" : null;
    }
  } catch (e) {
    if (e instanceof Error && e.message === "UNAVAILABLE")
      redirect("/swaps?notice=unavailable");
    throw e;
  }
  if (event) notifySwap(id, event, userId);
  revalidatePath("/swaps");
}

export async function sendMessage(f: FormData) {
  const userId = await requireUserId();
  const swapId = String(f.get("swapId"));
  const body = z.string().trim().min(1).max(1000).parse(f.get("body"));
  const swap = await db.swapRequest.findFirst({
    where: {
      id: swapId,
      status: { in: ["PENDING", "ACCEPTED", "COMPLETED"] },
      OR: [{ requesterId: userId }, { requested: { ownerId: userId } }],
    },
    include: { requested: { select: { ownerId: true } } },
  });
  if (!swap) return;
  const otherId =
    swap.requesterId === userId ? swap.requested.ownerId : swap.requesterId;
  if (await isBlockedBetween(userId, otherId))
    redirect("/swaps?notice=cannot_message");
  const recent = await db.message.count({
    where: {
      senderId: userId,
      createdAt: { gt: new Date(Date.now() - 10 * 60 * 1000) },
    },
  });
  if (recent >= MAX_MESSAGES_PER_10_MIN)
    redirect("/swaps?notice=limit_messages");
  await db.message.create({ data: { swapId, senderId: userId, body } });
  revalidatePath("/swaps");
}

// Deletes the Neon Auth account. Tries the sign-in API first; if Neon refuses (for example because
// self-service deletion is not enabled), falls back to the Neon API when NEON_API_KEY, NEON_PROJECT_ID
// and NEON_BRANCH_ID are set. The reason for a failure is always printed in the server log.
async function deleteLogin(userId: string, password: string) {
  const res = await auth.deleteUser({ password });
  if (!res.error) return true;
  console.error("Neon Auth deleteUser failed:", JSON.stringify(res.error));

  const {
    NEON_API_KEY: key,
    NEON_PROJECT_ID: project,
    NEON_BRANCH_ID: branch,
  } = process.env;
  if (!key || !project || !branch) {
    console.error(
      "No Neon API fallback configured (NEON_API_KEY, NEON_PROJECT_ID, NEON_BRANCH_ID).",
    );
    return false;
  }
  try {
    const url = `https://console.neon.tech/api/v2/projects/${encodeURIComponent(project)}/branches/${encodeURIComponent(branch)}/auth/users/${encodeURIComponent(userId)}`;
    const r = await fetch(url, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok)
      console.error("Neon API delete user failed:", r.status, await r.text());
    return r.ok;
  } catch (e) {
    console.error("Neon API delete user failed:", e);
    return false;
  }
}

const wishSchema = z.object({
  title: text,
  author: z.string().trim().max(200).optional(),
  note: z.string().trim().max(300).optional(),
});

export async function addWish(f: FormData) {
  const ownerId = await requireUserId();
  const p = wishSchema.safeParse(data(f));
  if (!p.success) redirect("/wishlist");
  if ((await db.wishlistItem.count({ where: { ownerId } })) >= MAX_WISHES)
    redirect("/wishlist?notice=limit_wishes");
  const { title, author, note } = p.data;
  await db.wishlistItem.create({
    data: { ownerId, title, author: author || null, note: note || null },
  });
  revalidatePath("/wishlist");
  redirect("/wishlist");
}

export async function deleteWish(f: FormData) {
  const ownerId = await requireUserId();
  await db.wishlistItem.deleteMany({
    where: { id: String(f.get("id")), ownerId },
  });
  revalidatePath("/wishlist");
}

export async function deleteAccount(f: FormData) {
  const user = await requireUser();
  const me = user.id;
  if (
    String(f.get("confirm") ?? "")
      .trim()
      .toUpperCase() !== "DELETE"
  )
    redirect("/profile?notice=delete_confirm");
  const password = String(f.get("password") ?? "");
  if (!password) redirect("/profile?notice=delete_password");
  // Re-check the password before anything is removed
  const check = await auth.signIn.email({ email: user.email, password });
  if (check.error) redirect("/profile?notice=delete_password");

  // 1. Remove the person's data. Safe to run again if a later step failed.
  const closed = await db.$transaction(
    async (tx) => {
      const open = await tx.swapRequest.findMany({
        where: {
          status: { in: ["PENDING", "ACCEPTED"] },
          OR: [{ requesterId: me }, { requested: { ownerId: me } }],
        },
        include: {
          requester: true,
          offered: true,
          requested: { include: { owner: true } },
        },
      });
      const mails: {
        to: { name: string; email: string; locale: string | null };
        offered: string;
        requested: string;
      }[] = [];
      for (const s of open) {
        if (await cancelOpenSwap(tx, s.id)) {
          const other = s.requesterId === me ? s.requested.owner : s.requester;
          mails.push({
            to: { name: other.name, email: other.email, locale: other.locale },
            offered: s.offered.title,
            requested: s.requested.title,
          });
        }
      }
      await tx.wishlistItem.deleteMany({ where: { ownerId: me } });
      await tx.block.deleteMany({
        where: { OR: [{ blockerId: me }, { blockedId: me }] },
      });
      await tx.message.deleteMany({ where: { senderId: me } });
      await tx.rating.updateMany({
        where: { raterId: me },
        data: { comment: null },
      });
      await tx.bookPhoto.deleteMany({ where: { book: { ownerId: me } } });
      // Books that were never swapped are deleted. Swapped ones stay in the other person's history.
      await tx.book.deleteMany({
        where: { ownerId: me, status: { not: "SWAPPED" } },
      });
      await tx.book.updateMany({
        where: { ownerId: me },
        data: { hasPhoto: false },
      });
      await tx.profile.updateMany({
        where: { id: me },
        data: {
          name: "Deleted user",
          email: `deleted-${me}@deleted.invalid`,
          city: "",
          bio: null,
          deletedAt: new Date(),
        },
      });
      return mails;
    },
    { timeout: 20000 },
  );
  notifyAccountClosed(closed);

  // 2. Delete the login itself
  if (!(await deleteLogin(me, password)))
    redirect("/profile?notice=delete_login_failed");
  try {
    await auth.signOut();
  } catch {
    // the session is already gone
  }
  redirect("/?notice=deleted");
}

export async function setReportResolved(f: FormData) {
  await requireAdmin();
  await db.report.updateMany({
    where: { id: String(f.get("id")) },
    data: { resolved: f.get("resolved") === "true" },
  });
  revalidatePath("/admin/reports");
}

export async function suspendUser(f: FormData) {
  const admin = await requireAdmin();
  const userId = String(f.get("userId"));
  const reportId = String(f.get("reportId") ?? "");
  if (userId === admin.id) return; // an admin can't suspend themselves
  const cancelled: string[] = [];
  await db.$transaction(
    async (tx) => {
      const target = await tx.profile.findUnique({
        where: { id: userId },
        select: { deletedAt: true },
      });
      if (!target || target.deletedAt) return;
      await tx.profile.update({
        where: { id: userId },
        data: { suspendedAt: new Date() },
      });
      const open = await tx.swapRequest.findMany({
        where: {
          status: { in: ["PENDING", "ACCEPTED"] },
          OR: [{ requesterId: userId }, { requested: { ownerId: userId } }],
        },
        select: { id: true },
      });
      for (const s of open)
        if (await cancelOpenSwap(tx, s.id)) cancelled.push(s.id);
      if (reportId)
        await tx.report.updateMany({
          where: { id: reportId },
          data: { resolved: true },
        });
    },
    { timeout: 20000 },
  );
  for (const id of cancelled) notifySwap(id, "cancelled", userId);
  revalidatePath("/admin/reports");
}

export async function unsuspendUser(f: FormData) {
  await requireAdmin();
  await db.profile.updateMany({
    where: { id: String(f.get("userId")) },
    data: { suspendedAt: null },
  });
  revalidatePath("/admin/reports");
}

export async function blockUser(f: FormData) {
  const me = await requireUserId();
  const target = String(f.get("userId"));
  const back = safePath(f.get("returnTo"));
  if (
    target === me ||
    !(await db.profile.findUnique({
      where: { id: target },
      select: { id: true },
    }))
  )
    redirect(back);
  await db.$transaction(async (tx) => {
    await tx.block.createMany({
      data: [{ blockerId: me, blockedId: target }],
      skipDuplicates: true,
    });
    const open = await tx.swapRequest.findMany({
      where: {
        status: { in: ["PENDING", "ACCEPTED"] },
        OR: [
          { requesterId: me, requested: { ownerId: target } },
          { requesterId: target, requested: { ownerId: me } },
        ],
      },
      select: { id: true },
    });
    for (const sw of open) await cancelOpenSwap(tx, sw.id);
  });
  revalidatePath("/swaps");
  // The blocked person's page is no longer reachable, so don't return to it
  redirect(
    back.startsWith("/users/")
      ? "/books?notice=blocked"
      : `${back}?notice=blocked`,
  );
}

export async function unblockUser(f: FormData) {
  const me = await requireUserId();
  await db.block.deleteMany({
    where: { blockerId: me, blockedId: String(f.get("userId")) },
  });
  redirect("/blocked?notice=unblocked");
}

export async function reportUser(f: FormData) {
  const me = await requireUserId();
  const p = z
    .object({
      userId: z.string().min(1),
      reason: z.enum(["spam", "scam", "harassment", "inappropriate", "other"]),
      details: z.string().trim().max(1000),
      swapId: z.string(),
    })
    .parse({
      userId: f.get("userId"),
      reason: f.get("reason"),
      details: f.get("details") ?? "",
      swapId: f.get("swapId") ?? "",
    });
  const back = safePath(f.get("returnTo"));
  if (
    p.userId === me ||
    !(await db.profile.findUnique({
      where: { id: p.userId },
      select: { id: true },
    }))
  )
    redirect(back);
  const today = await db.report.count({
    where: { reporterId: me, createdAt: { gt: new Date(Date.now() - DAY) } },
  });
  if (today >= MAX_REPORTS_PER_DAY) redirect(`${back}?notice=limit_reports`);
  const report = await db.report.create({
    data: {
      reporterId: me,
      reportedId: p.userId,
      reason: p.reason,
      details: p.details || null,
      swapId: p.swapId || null,
    },
  });
  notifyReport(report.id);
  redirect(`${back}?notice=reported`);
}

export async function rateSwap(f: FormData) {
  const userId = await requireUserId();
  const swapId = String(f.get("swapId"));
  const score = z.coerce.number().int().min(1).max(5).parse(f.get("score"));
  const comment =
    z
      .string()
      .trim()
      .max(500)
      .parse(f.get("comment") ?? "") || null;
  const swap = await db.swapRequest.findFirst({
    where: {
      id: swapId,
      status: "COMPLETED",
      OR: [{ requesterId: userId }, { requested: { ownerId: userId } }],
    },
    include: { requested: true },
  });
  if (!swap) return;
  const rateeId =
    swap.requesterId === userId ? swap.requested.ownerId : swap.requesterId;
  await db.rating.createMany({
    data: [{ swapId, raterId: userId, rateeId, score, comment }],
    skipDuplicates: true,
  });
  revalidatePath("/swaps");
}

// Remembers the language the person picked (for a year)
export async function setLocale(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
  });
  // Signed-in members get their swap emails in the same language
  const me = await getUser();
  if (me)
    await db.profile.updateMany({ where: { id: me.id }, data: { locale } });
  revalidatePath("/", "layout");
}
