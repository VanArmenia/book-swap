"use client";
import { useState } from "react";

// Uses the phone's share sheet when there is one, otherwise copies the link
export default function ShareButton({ title, text }: { title: string; text: string }) {
  const [done, setDone] = useState("");
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setDone("Link copied");
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setDone("Copy the link from the address bar");
    }
    setTimeout(() => setDone(""), 3000);
  }
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={share} className="btn-outline">Share</button>
      {done && <span role="status" className="text-sm text-gray-600">{done}</span>}
    </span>
  );
}
