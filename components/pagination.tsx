import Link from "next/link";

// Previous / next links that keep the current filters. Renders nothing for a single page.
export default function Pagination({ path, params, page, pages }: { path: string; params: Record<string, string | undefined>; page: number; pages: number }) {
  if (pages <= 1) return null;
  const href = (n: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    if (n > 1) sp.set("page", String(n));
    const qs = sp.toString();
    return qs ? `${path}?${qs}` : path;
  };
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 pt-2">
      {page > 1 ? <Link href={href(page - 1)} className="btn-outline" rel="prev">← Previous</Link> : <span className="w-24" />}
      <span className="muted">Page {page} of {pages}</span>
      {page < pages ? <Link href={href(page + 1)} className="btn-outline" rel="next">Next →</Link> : <span className="w-24" />}
    </nav>
  );
}
