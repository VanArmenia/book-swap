import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getUser } from "@/lib/session";
import { logout } from "@/lib/actions";
import { isAdminEmail } from "@/lib/admin";
import { getT } from "@/lib/i18n/server";
import { clientMessages } from "@/lib/i18n/messages";
import { I18nProvider } from "@/components/i18n-provider";
import LanguageSwitcher from "@/components/language-switcher";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
    title: { default: "BookSwap", template: "%s · BookSwap" },
    description: t("meta.description"),
    openGraph: { siteName: "BookSwap", type: "website" },
  };
}

const link =
  "whitespace-nowrap px-2 py-2 text-gray-600 hover:text-black sm:px-3";

async function UserLinks() {
  const user = await getUser();
  const { t } = await getT();
  return user ? (
    <>
      <Link href="/books" className={link}>
        {t("nav.explore")}
      </Link>
      <Link href="/my-books" className={link}>
        {t("nav.myBooks")}
      </Link>
      <Link href="/swaps" className={link}>
        {t("nav.swaps")}
      </Link>
      <Link href="/profile" className={link}>
        {t("nav.profile")}
      </Link>
      {isAdminEmail(user.email) && (
        <Link href="/admin/reports" className={link}>
          {t("nav.admin")}
        </Link>
      )}
      <form action={logout}>
        <button className="whitespace-nowrap bg-transparent px-2 py-2 text-gray-600 hover:bg-transparent hover:text-black sm:px-3">
          {t("nav.logout")}
        </button>
      </form>
    </>
  ) : (
    <>
      <Link href="/books" className={link}>
        {t("nav.explore")}
      </Link>
      <Link href="/login" className={link}>
        {t("nav.signin")}
      </Link>
      <Link
        href="/register"
        className="ml-1 rounded-md bg-emerald-700 px-5 py-2 font-medium text-white hover:bg-emerald-800"
      >
        {t("nav.join")}
      </Link>
    </>
  );
}

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t, locale } = await getT();
  return (
    <html lang={locale}>
      <body className="font-sans text-gray-900">
        <I18nProvider locale={locale} messages={clientMessages(locale)}>
          <header className="border-b border-gray-200">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <Link href="/" className="font-serif text-2xl font-bold">
                BookSwap
              </Link>
              <form
                action="/books"
                className="order-last flex w-full items-center gap-2 rounded-md bg-gray-100 px-3 sm:order-none sm:w-auto sm:flex-1"
              >
                <span aria-hidden className="text-gray-400">
                  ⌕
                </span>
                <input
                  name="q"
                  placeholder={t("nav.searchPlaceholder")}
                  aria-label={t("nav.searchLabel")}
                  className="flex-1 bg-transparent"
                  style={{ border: 0, outline: "none" }}
                />
              </form>
              <nav className="ml-auto flex flex-wrap items-center justify-end text-sm sm:ml-0">
                <Suspense fallback={null}>
                  <UserLinks />
                </Suspense>
              </nav>
            </div>
          </header>
          <main className="mx-auto max-w-5xl px-4 py-8 space-y-6">
            {children}
          </main>
          <footer className="border-t border-gray-200">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-gray-500">
              <span>© {new Date().getFullYear()} BookSwap</span>
              <nav className="flex items-center gap-4">
                <Link href="/terms" className="hover:text-black">
                  {t("footer.terms")}
                </Link>
                <Link href="/privacy" className="hover:text-black">
                  {t("footer.privacy")}
                </Link>
                <LanguageSwitcher />
              </nav>
            </div>
          </footer>
        </I18nProvider>
      </body>
    </html>
  );
}
