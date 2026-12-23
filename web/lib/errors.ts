// The database functions raise short codes; this turns them into words for students.
const MESSAGES: Record<string, string> = {
  not_signed_in: "Please sign in first.",
  premium_required: "This needs Premium. Upgrade to unlock the full question bank and timed mock tests.",
  daily_limit: "You have used today's free questions. Come back tomorrow, or upgrade to Premium for unlimited practice.",
  no_questions: "There are no questions for this choice yet. Try another subject.",
  not_found: "We could not find that quiz.",
  already_submitted: "This quiz was already submitted.",
  not_submitted: "This quiz has not been submitted yet.",
  bad_plan: "That plan is not available.",
  bad_method: "Choose Easypaisa, JazzCash, Raast or bank transfer.",
  nothing_due: "Nothing to revise right now. Questions you get wrong come back here the next day.",
  bad_txn: "Enter the transaction ID from your payment message (4 to 64 characters).",
  duplicate_txn: "This transaction ID was already submitted.",
  too_many_pending: "You already have payments waiting for approval. Please wait for them to be checked.",
  forbidden: "Only admins can do that.",
  weekly_closed: "The weekend mock is closed right now. It opens again on Friday.",
  bad_code: "This code is not valid. It may have expired, or you may have used it already.",
  no_account: "Nobody has signed in with that email yet. Ask them to sign in to the site once, then try again.",
  bad_reason: "Please write what is wrong (at least 5 letters).",
  not_pending: "This payment was already reviewed.",
};

export function friendlyError(error: { message?: string } | null | undefined): string {
  const code = error?.message ?? "";
  return MESSAGES[code] ?? "Something went wrong. Please try again.";
}

export function errorCode(error: { message?: string } | null | undefined): string | null {
  const code = error?.message ?? "";
  return code in MESSAGES ? code : null;
}
