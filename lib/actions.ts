"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { requireUser, requireUserId } from "@/lib/session";
import { notifySwap } from "@/lib/email";

const text = z.string().trim().min(1).max(200);
const data = (f: FormData) => Object.fromEntries(f);

export async function register(f: FormData) {
  const p = z
    .object({
      name: text,
      city: text,
      email: z.string().trim().toLowerCase().email(),
      password: z.string().min(8).max(72),
    })
    .safeParse(data(f));
  if (!p.success) redirect("/register?error=Check+your+details");
  const { name, city, email, password } = p.data;
  const res = await auth.signUp.email({ name, email, password });
  if (res.error || !res.data?.user)
    redirect(
      `/register?error=${encodeURIComponent(res.error?.message || "Sign up failed")}`,
    );
  const { id } = res.data.user;
  await db.profile.upsert({
    where: { id },
    create: { id, name, email, city },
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
      `/login?error=${encodeURIComponent(error.message || "Sign in failed")}`,
    );
  redirect("/books");
}

export async function logout() {
  await auth.signOut();
  redirect("/");
}

export async function saveProfile(f: FormData) {
  const user = await requireUser();
  const city = text.parse(f.get("city"));
  await db.profile.upsert({
    where: { id: user.id },
    create: { id: user.id, name: user.name, email: user.email, city },
    update: { city },
  });
  redirect("/my-books");
}

const bookSchema = z.object({
  title: text,
  author: text,
  isbn: z.string().trim().max(20).optional(),
  condition: z.enum(["New", "Good", "Worn"]),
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

export async function saveBook(f: FormData) {
  const ownerId = await requireUserId();
  const { coverUrl, ...fields } = bookSchema.parse(data(f));
  const book = { ...fields, coverUrl: coverUrl || null };

  let photo: { data: Uint8Array<ArrayBuffer>; mime: string } | null = null;
  const file = f.get("photo");
  if (file instanceof File && file.size > 0) {
    if (file.size > 1_000_000) throw new Error("Photo is too large (max 1 MB)");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mime = imageMime(bytes);
    if (!mime) throw new Error("Photo must be a JPEG, PNG or WebP image");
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
      where: { id: requestedId, ownerId: { not: userId }, status: "AVAILABLE" },
    }),
  ]);
  if (!offered || !requested) redirect("/books");
  const dup = await db.swapRequest.findFirst({
    where: { offeredId, requestedId, status: "PENDING" },
  });
  if (!dup) {
    const swap = await db.swapRequest.create({
      data: { requesterId: userId, offeredId, requestedId },
    });
    notifySwap(swap.id, "requested");
  }
  redirect("/swaps");
}

export async function updateSwap(f: FormData) {
  const userId = await requireUserId();
  const id = String(f.get("id"));
  const action = z
    .enum(["accept", "decline", "cancel", "complete"])
    .parse(f.get("action"));
  const event = await db.$transaction(async (tx) => {
    let event: "accepted" | "declined" | "cancelled" | "completed" | null =
      null;
    const s = await tx.swapRequest.findUniqueOrThrow({
      where: { id },
      include: { requested: true },
    });
    const isOwner = s.requested.ownerId === userId;
    const isRequester = s.requesterId === userId;
    const books = [s.offeredId, s.requestedId];
    if (action === "accept" && isOwner && s.status === "PENDING") {
      const locked = await tx.book.updateMany({
        where: { id: { in: books }, status: "AVAILABLE" },
        data: { status: "RESERVED" },
      });
      if (locked.count !== 2) throw new Error("A book is no longer available");
      const won = await tx.swapRequest.updateMany({
        where: { id, status: "PENDING" },
        data: { status: "ACCEPTED" },
      });
      if (won.count !== 1) throw new Error("Request changed, try again");
      await tx.swapRequest.updateMany({
        where: {
          id: { not: id },
          status: "PENDING",
          OR: [{ offeredId: { in: books } }, { requestedId: { in: books } }],
        },
        data: { status: "CANCELLED" },
      });
      event = "accepted";
    } else if (
      (action === "decline" && isOwner) ||
      (action === "cancel" && isRequester)
    ) {
      const r = await tx.swapRequest.updateMany({
        where: { id, status: "PENDING" },
        data: { status: action === "decline" ? "DECLINED" : "CANCELLED" },
      });
      if (r.count) event = action === "decline" ? "declined" : "cancelled";
    } else if (action === "complete" && isOwner) {
      const done = await tx.swapRequest.updateMany({
        where: { id, status: "ACCEPTED" },
        data: { status: "COMPLETED" },
      });
      if (done.count) {
        await tx.book.updateMany({
          where: { id: { in: books } },
          data: { status: "SWAPPED" },
        });
        event = "completed";
      }
    }
    return event;
  });
  if (event) notifySwap(id, event);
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
  });
  if (!swap) return;
  await db.message.create({ data: { swapId, senderId: userId, body } });
  revalidatePath("/swaps");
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
