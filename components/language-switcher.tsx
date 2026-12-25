"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LOCALES, LOCALE_NAMES } from "@/lib/i18n/config";
import { setLocale } from "@/lib/actions";
import { useI18n } from "@/components/i18n-provider";

export default function LanguageSwitcher() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <select
      aria-label={t("c.language")}
      value={locale}
      disabled={pending}
      onChange={(e) => start(async () => { await setLocale(e.target.value); router.refresh(); })}
      className="w-auto cursor-pointer rounded-md px-2 py-1 text-sm"
    >
      {LOCALES.map((l) => <option key={l} value={l} lang={l}>{LOCALE_NAMES[l]}</option>)}
    </select>
  );
}
