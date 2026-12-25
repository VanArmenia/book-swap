import { SITE } from "@/lib/site";
import { getT } from "@/lib/i18n/server";

export default async function LegalPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { t, locale } = await getT();
  return (
    <article className="mx-auto max-w-3xl space-y-4 text-gray-700 [&_h2]:pt-4 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:text-gray-900 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
      <h1 className="page-title text-gray-900">{title}</h1>
      {locale !== "en" && (
        <p
          role="note"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          {t("legal.englishOnly")}
        </p>
      )}
      <p className="muted">{t("legal.updated", { date: SITE.updated })}</p>
      {children}
    </article>
  );
}
