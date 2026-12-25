import Link from "next/link";
import { getT } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <div className="card mx-auto max-w-md space-y-3 py-10 text-center">
      <h1 className="page-title">{t("notFound.title")}</h1>
      <p className="text-gray-600">{t("notFound.text")}</p>
      <div className="flex justify-center gap-3 pt-2">
        <Link href="/books" className="btn">{t("notFound.browse")}</Link>
        <Link href="/" className="btn-outline">{t("notFound.home")}</Link>
      </div>
    </div>
  );
}
