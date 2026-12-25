"use client";
import { createContext, useContext, useMemo } from "react";
import type { Locale } from "@/lib/i18n/config";
import { makeT, type T } from "@/lib/i18n/translate";

const Ctx = createContext<{ locale: Locale; t: T } | null>(null);

// Gives browser-side components the same translations the server uses
export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Record<string, string>; children: React.ReactNode }) {
  const value = useMemo(() => ({ locale, t: makeT(locale, messages) }), [locale, messages]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside I18nProvider");
  return v;
}
export const useT = () => useI18n().t;
