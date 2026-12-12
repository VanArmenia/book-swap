import { blockUser, reportUser } from "@/lib/actions";

export default function SafetyMenu({ userId, swapId, returnTo }: { userId: string; swapId?: string; returnTo: string }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-gray-500 hover:text-gray-800">Report or block</summary>
      <div className="mt-2 space-y-4 rounded-xl border border-gray-200 bg-white p-4">
        <form action={reportUser} className="form">
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="swapId" value={swapId ?? ""} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <label className="field">Report this person
            <select name="reason" defaultValue="spam">
              <option value="spam">Spam</option>
              <option value="scam">Scam or fake listing</option>
              <option value="harassment">Harassment</option>
              <option value="inappropriate">Inappropriate content</option>
              <option value="other">Something else</option>
            </select>
          </label>
          <textarea name="details" rows={3} maxLength={1000} placeholder="What happened? (optional)" aria-label="Details" />
          <button className="btn-outline self-start">Send report</button>
        </form>
        <form action={blockUser} className="space-y-2 border-t border-gray-200 pt-4">
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <p className="text-gray-600">Blocking cancels your open swaps with them. You won&apos;t see each other&apos;s books and can&apos;t message each other.</p>
          <button className="bg-red-700 hover:bg-red-800">Block this person</button>
        </form>
      </div>
    </details>
  );
}
