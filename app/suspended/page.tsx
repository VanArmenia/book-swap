import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { logout } from "@/lib/actions";
import { SITE } from "@/lib/site";
import { getT } from "@/lib/i18n/server";

export default async function Page() {
  const user = await requireUser();
  const { t } = await getT();
  const profile = await db.profile.findUnique({
    where: { id: user.id },
    select: { suspendedAt: true },
  });
  if (!profile?.suspendedAt) redirect("/");
  return (
    <div className="mx-auto max-w-md space-y-6 py-6 text-center">
      <h1 className="page-title">{t("suspended.title")}</h1>
      <p className="text-gray-600">
        {t("suspended.text", { email: SITE.contactEmail })}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/profile" className="btn-outline">
          {t("suspended.profile")}
        </Link>
        <form action={logout}>
          <button>{t("nav.logout")}</button>
        </form>
      </div>
    </div>
  );
}
