import { blockUser, reportUser } from "@/lib/actions";
import { getT } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/types";

const REASONS = ["spam", "scam", "harassment", "inappropriate", "other"] as const;

export default async function SafetyMenu({ userId, swapId, returnTo }: { userId: string; swapId?: string; returnTo: string }) {
  const { t } = await getT();
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-gray-500 hover:text-gray-800">{t("safety.summary")}</summary>
      <div className="mt-2 space-y-4 rounded-xl border border-gray-200 bg-white p-4">
        <form action={reportUser} className="form">
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="swapId" value={swapId ?? ""} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <label className="field">{t("safety.reportThis")}
            <select name="reason" defaultValue="spam">
              {REASONS.map((r) => <option key={r} value={r}>{t(`safety.reason.${r}` as MessageKey)}</option>)}
            </select>
          </label>
          <textarea name="details" rows={3} maxLength={1000} placeholder={t("safety.detailsPlaceholder")} aria-label={t("safety.detailsLabel")} />
          <button className="btn-outline self-start">{t("safety.send")}</button>
        </form>
        <form action={blockUser} className="space-y-2 border-t border-gray-200 pt-4">
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <p className="text-gray-600">{t("safety.blockInfo")}</p>
          <button className="bg-red-700 hover:bg-red-800">{t("safety.block")}</button>
        </form>
      </div>
    </details>
  );
}
