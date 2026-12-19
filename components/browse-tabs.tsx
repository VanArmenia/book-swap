import Link from "next/link";

export default function BrowseTabs({ active }: { active: "books" | "wanted" }) {
  const tab = (on: boolean) =>
    `rounded-full px-4 py-2 text-sm font-medium ${on ? "bg-emerald-700 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`;
  return (
    <div className="flex gap-2">
      <Link href="/books" className={tab(active === "books")}>Available books</Link>
      <Link href="/wishlist" className={tab(active === "wanted")}>Wanted list</Link>
    </div>
  );
}
