"use server";
import { redirect } from "next/navigation";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export type CheckoutState = { message: string } | null;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

const WORDS: Record<string, string> = {
  bad_test: "Choose the test this pass is for.",
  bad_sender: "Enter the mobile number or account you paid from.",
  bad_screenshot: "The screenshot could not be attached. Please try again.",
};

// The price with a discount code, or why the code does not work.
export async function checkCode(plan: string, code: string): Promise<{ ok: true; code: string; percent: number; price: number } | { ok: false; message: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("promo_price", { p_plan: plan, p_code: code });
  return error ? { ok: false, message: friendlyError(error) } : { ok: true, code: data.code, percent: data.percent, price: data.price };
}

export async function submitPayment(_prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { message: "Please sign in again." };

  // Optional screenshot: stored privately in the student's own folder.
  let screenshot: string | null = null;
  const file = form.get("screenshot");
  if (file instanceof File && file.size > 0) {
    const ext = TYPES[file.type];
    if (!ext) return { message: "The screenshot must be a JPG, PNG or WebP image." };
    if (file.size > 3 * 1024 * 1024) return { message: "The screenshot must be smaller than 3 MB." };
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("payment-proofs").upload(path, file, { contentType: file.type });
    if (error) return { message: "The screenshot could not be uploaded. Try again, or submit without it." };
    screenshot = path;
  }

  const { error } = await supabase.rpc("submit_payment", {
    p_plan: String(form.get("plan") ?? ""), p_method: String(form.get("method") ?? ""),
    p_txn: String(form.get("txn") ?? ""), p_sender: String(form.get("sender") ?? ""),
    p_test: String(form.get("test") ?? "") || null, p_screenshot: screenshot, p_code: String(form.get("code") ?? "") || null,
  });
  if (error) return { message: WORDS[error.message] ?? friendlyError(error) };
  redirect("/account?paid=1");
}
