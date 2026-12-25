import Link from "next/link";
import { requestSwap } from "@/lib/actions";
import { getT } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";

// "Offer a swap" form for one book, or a hint when the person can't offer yet
export default async function OfferForm({ bookId, signedIn, mine }: { bookId: string; signedIn: boolean; mine: { id: string; title: string }[] }) {
  const { t } = await getT();
  if (mine.length > 0) {
    return (
      <form action={requestSwap} className="flex flex-col gap-2 sm:flex-row">
        <input type="hidden" name="requestedId" value={bookId} />
        <select name="offeredId" aria-label={t("offer.bookToOffer")} className="min-w-0 flex-1">{mine.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select>
        <button>{t("offer.submit")}</button>
      </form>
    );
  }
  const link = (href: string) => (c: string) => <Link href={href} className="underline">{c}</Link>;
  return (
    <p className="text-sm text-gray-500">
      {signedIn ? rich(t("offer.addFirst"), { a: link("/my-books") }) : rich(t("offer.login"), { a: link("/login") })}
    </p>
  );
}
