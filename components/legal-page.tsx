import { SITE } from "@/lib/site";

export default function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl space-y-4 text-gray-700 [&_h2]:pt-4 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:text-gray-900 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
      <h1 className="page-title text-gray-900">{title}</h1>
      <p className="muted">Last updated {SITE.updated}</p>
      {children}
    </article>
  );
}
