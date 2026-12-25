"use client";
import Link from "next/link";
import { useT } from "@/components/i18n-provider";

// Shown when a page fails while loading. The reference lets you find the matching entry in the server logs.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT();
  return (
    <div className="card mx-auto max-w-md space-y-3 py-10 text-center">
      <h1 className="page-title">{t("c.error.title")}</h1>
      <p className="text-gray-600">{t("c.error.text")}</p>
      {error.digest && <p className="muted">{t("c.error.reference", { code: error.digest })}</p>}
      <div className="flex justify-center gap-3 pt-2">
        <button onClick={reset}>{t("c.error.retry")}</button>
        <Link href="/" className="btn-outline">{t("c.error.home")}</Link>
      </div>
    </div>
  );
}
