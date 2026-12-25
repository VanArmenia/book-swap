import Link from "next/link";
import { getT } from "@/lib/i18n/server";

// Previous / next links that keep the current filters. Renders nothing for a single page.
export default async function Pagination({
  path,
  params,
  page,
  pages,
}: {
  path: string;
  params: Record<string, string | undefined>;
  page: number;
  pages: number;
}) {
  if (pages <= 1) return null;
  const { t } = await getT();
  const href = (n: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    if (n > 1) sp.set("page", String(n));
    const qs = sp.toString();
    return qs ? `${path}?${qs}` : path;
  };
  return (
    <nav
      aria-label={t("pagination.label")}
      className="flex items-center justify-between gap-3 pt-2"
    >
      {page > 1 ? (
        <Link href={href(page - 1)} className="btn-outline" rel="prev">
          {t("pagination.prev")}
        </Link>
      ) : (
        <span className="w-24" />
      )}
      <span className="muted">{t("pagination.page", { page, pages })}</span>
      {page < pages ? (
        <Link href={href(page + 1)} className="btn-outline" rel="next">
          {t("pagination.next")}
        </Link>
      ) : (
        <span className="w-24" />
      )}
    </nav>
  );
}
