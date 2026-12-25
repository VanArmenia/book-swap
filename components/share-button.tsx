"use client";
import { useState } from "react";
import { useT } from "@/components/i18n-provider";

// Uses the phone's share sheet when there is one, otherwise copies the link
export default function ShareButton({
  title,
  text,
}: {
  title: string;
  text: string;
}) {
  const t = useT();
  const [done, setDone] = useState("");
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setDone(t("c.linkCopied"));
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setDone(t("c.copyFromBar"));
    }
    setTimeout(() => setDone(""), 3000);
  }
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={share} className="btn-outline">
        {t("c.share")}
      </button>
      {done && (
        <span role="status" className="text-sm text-gray-600">
          {done}
        </span>
      )}
    </span>
  );
}
