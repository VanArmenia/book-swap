import "./globals.css";
import Link from "next/link";
import { Suspense } from "react";
import { getUser } from "@/lib/session";
import { logout } from "@/lib/actions";

export const metadata = { title: "BookSwap" };

async function UserLinks() {
  return (await getUser()) ? (<>
    <Link href="/my-books">My books</Link>
    <Link href="/swaps">Swaps</Link>
    <form action={logout}><button>Log out</button></form>
  </>) : (<>
    <Link href="/login">Log in</Link>
    <Link href="/register">Sign up</Link>
  </>);
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="max-w-3xl mx-auto p-4">
        <nav className="flex flex-wrap gap-4 items-center mb-8">
          <Link href="/" className="font-bold">BookSwap</Link>
          <Link href="/books">Browse</Link>
          <Suspense><UserLinks /></Suspense>
        </nav>
        <main className="space-y-6">{children}</main>
      </body>
    </html>
  );
}
