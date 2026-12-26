import { getT } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/types";

const styles: Record<string, string> = {
  AVAILABLE: "bg-emerald-100 text-emerald-800",
  RESERVED: "bg-amber-100 text-amber-800",
  SWAPPED: "bg-gray-200 text-gray-700",
  PENDING: "bg-amber-100 text-amber-800",
  ACCEPTED: "bg-emerald-100 text-emerald-800",
  DECLINED: "bg-rose-100 text-rose-800",
  CANCELLED: "bg-gray-200 text-gray-700",
  COMPLETED: "bg-sky-100 text-sky-800",
};

export default async function StatusBadge({ status }: { status: string }) {
  const { t } = await getT();
  return <span className={`badge ${styles[status] ?? "bg-gray-200 text-gray-700"}`}>{t(`status.${status}` as MessageKey)}</span>;
}
