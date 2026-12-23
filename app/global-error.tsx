"use client";
import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

// Last resort when even the page layout fails. Needs its own <html>, so it uses plain styles.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { Sentry.captureException(error); }, [error]);
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "4rem 1rem" }}>
        <h1>Something went wrong</h1>
        <p>Sorry, BookSwap hit an unexpected problem. Please try again.</p>
        {error.digest && <p style={{ color: "#6b7280", fontSize: 14 }}>Reference: {error.digest}</p>}
        <button onClick={reset} style={{ padding: "0.6rem 1.2rem", fontSize: 16 }}>Try again</button>
      </body>
    </html>
  );
}
