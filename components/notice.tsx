import { noticeText } from "@/lib/notices";

export default function Notice({ code }: { code?: string }) {
  const text = noticeText(code);
  if (!text) return null;
  return <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{text}</p>;
}
