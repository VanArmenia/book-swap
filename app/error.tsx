"use client";
import Link from "next/link";

// Shown when a page fails while loading. The reference lets you find the matching entry in the server logs.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card mx-auto max-w-md space-y-3 py-10 text-center">
      <h1 className="page-title">Something went wrong</h1>
      <p className="text-gray-600">Sorry, this page failed to load. Please try again. If it keeps happening, let us know.</p>
      {error.digest && <p className="muted">Reference: {error.digest}</p>}
      <div className="flex justify-center gap-3 pt-2">
        <button onClick={reset}>Try again</button>
        <Link href="/" className="btn-outline">Home</Link>
      </div>
    </div>
  );
}
