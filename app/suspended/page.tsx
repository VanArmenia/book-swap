import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { logout } from "@/lib/actions";
import { SITE } from "@/lib/site";

export default async function Page() {
  const user = await requireUser();
  const profile = await db.profile.findUnique({ where: { id: user.id }, select: { suspendedAt: true } });
  if (!profile?.suspendedAt) redirect("/");
  return (
    <div className="mx-auto max-w-md space-y-6 py-6 text-center">
      <h1 className="page-title">Your account is suspended</h1>
      <p className="text-gray-600">
        Your books are hidden, your open swaps were cancelled, and you can&apos;t swap or send messages. If you think this is a mistake, contact us at {SITE.contactEmail}.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/profile" className="btn-outline">My profile and account</Link>
        <form action={logout}><button>Log out</button></form>
      </div>
    </div>
  );
}
