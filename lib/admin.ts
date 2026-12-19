import { notFound } from "next/navigation";
import { getUser } from "@/lib/session";

// ADMIN_EMAIL can hold one address or several separated by commas
export function adminEmails() {
  return (process.env.ADMIN_EMAIL ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
}

export function isAdminEmail(email?: string | null) {
  return !!email && adminEmails().includes(email.toLowerCase());
}

// Shows a 404 to everyone who is not an admin, so the page's existence isn't revealed
export async function requireAdmin() {
  const user = await getUser();
  if (!user || !isAdminEmail(user.email)) notFound();
  return user;
}
