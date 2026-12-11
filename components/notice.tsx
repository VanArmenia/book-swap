import { noticeText } from "@/lib/notices";

export default function Notice({ code }: { code?: string }) {
  const text = noticeText(code);
  if (!text) return null;
  return <p role="status" className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm">{text}</p>;
}
