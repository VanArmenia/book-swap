import Link from "next/link";
import { getT } from "@/lib/i18n/server";

export default async function BrowseTabs({ active }: { active: "books" | "wanted" }) {
  const { t } = await getT();
  const tab = (on: boolean) =>
    `rounded-full px-4 py-2 text-sm font-medium ${on ? "bg-emerald-700 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`;
  return (
    <div className="flex gap-2">
      <Link href="/books" className={tab(active === "books")}>{t("tabs.available")}</Link>
      <Link href="/wishlist" className={tab(active === "wanted")}>{t("tabs.wanted")}</Link>
    </div>
  );
}
