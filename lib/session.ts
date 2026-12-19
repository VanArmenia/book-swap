import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";

export async function getUser() {
  try {
    const { data } = await auth.getSession();
    return data?.user ?? null;
  } catch {
    // e.g. cookie refresh not allowed during render on /login or /register
    return null;
  }
}
export async function requireUser() {
  return (await getUser()) ?? redirect("/login");
}
// Signed in and has a profile (needed to own books and swap)
export async function requireUserId() {
  const { id } = await requireUser();
  const profile = await db.profile.findUnique({ where: { id }, select: { deletedAt: true, suspendedAt: true } });
  if (!profile || profile.deletedAt) redirect("/profile");
  if (profile.suspendedAt) redirect("/suspended");
  return id;
}
