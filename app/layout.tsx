import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getUser } from "@/lib/session";
import { logout } from "@/lib/actions";
import { isAdminEmail } from "@/lib/admin";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  title: { default: "BookSwap", template: "%s · BookSwap" },
  description: "Swap the books you've read for the ones you want.",
  openGraph: { siteName: "BookSwap", type: "website" },
};

const link =
  "whitespace-nowrap px-2 py-2 text-gray-600 hover:text-black sm:px-3";

async function UserLinks() {
  const user = await getUser();
  return user ? (
    <>
      <Link href="/books" className={link}>
        Explore
      </Link>
      <Link href="/my-books" className={link}>
        My books
      </Link>
      <Link href="/swaps" className={link}>
        Swaps
      </Link>
      <Link href="/profile" className={link}>
        Profile
      </Link>
      {isAdminEmail(user.email) && (
        <Link href="/admin/reports" className={link}>
          Admin
        </Link>
      )}
      <form action={logout}>
        <button className="whitespace-nowrap bg-transparent px-2 py-2 text-gray-600 hover:bg-transparent hover:text-black sm:px-3">
          Log out
        </button>
      </form>
    </>
  ) : (
    <>
      <Link href="/books" className={link}>
        Explore
      </Link>
      <Link href="/login" className={link}>
        Sign in
      </Link>
      <Link
        href="/register"
        className="ml-1 rounded-md bg-emerald-700 px-5 py-2 font-medium text-white hover:bg-emerald-800"
      >
        Join →
      </Link>
    </>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans text-gray-900">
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
                placeholder="Search for books, authors, cities…"
                aria-label="Search books"
                className="flex-1 bg-transparent"
                style={{ border: 0, outline: "none" }}
              />
            </form>
            <nav className="ml-auto flex items-center text-sm sm:ml-0">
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
            <nav className="flex gap-4">
              <Link href="/terms" className="hover:text-black">
                Terms
              </Link>
              <Link href="/privacy" className="hover:text-black">
                Privacy
              </Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
