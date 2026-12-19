// Short codes in the URL map to fixed messages, so a crafted link can't show arbitrary text.
const NOTICES: Record<string, string> = {
  unavailable: "That swap or book is no longer available.",
  limit_pending:
    "You already have 10 pending swap requests. Wait for replies or cancel some first.",
  limit_owner:
    "You already have 3 pending requests with this person. Wait for a reply first.",
  limit_daily:
    "You've reached today's limit of 20 swap requests. Try again tomorrow.",
  limit_messages:
    "You're sending messages too fast. Please wait a few minutes.",
  limit_reports: "You've reached today's limit for reports.",
  cannot_message: "You can't message this person.",
  blocked:
    "User blocked. Open swaps with them were cancelled and you won't see each other's books.",
  unblocked: "User unblocked.",
  saved: "Profile saved.",
  deleted: "Your account was deleted. Goodbye, and thanks for swapping.",
  delete_confirm:
    "The confirmation box must contain the word DELETE (nothing else). Nothing was deleted.",
  delete_password: "That password didn't work. Nothing was deleted.",
  delete_login_failed:
    "Your BookSwap data was removed, but we couldn't delete your login. Please try again below.",
  limit_wishes: "Your wishlist is full (20 books). Remove one to add another.",
  reported: "Thanks, your report was sent to the BookSwap team.",
};

export const noticeText = (code?: string) => (code ? NOTICES[code] : undefined);
