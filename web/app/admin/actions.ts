"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// All admin changes. The database also checks that the caller is an admin (row-level security
// and the review functions), so these cannot be misused by students even if called directly.

async function admin() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_admin");
  if (!data) throw new Error("forbidden");
  return supabase;
}

// Each decision is its own action (on its own button), so a form can never be read the wrong way.
async function reviewPayment(form: FormData, approve: boolean) {
  const supabase = await admin();
  const { error } = await supabase.rpc("review_payment", {
    p_payment: String(form.get("id")), p_approve: approve, p_note: String(form.get("note") ?? "") || null,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/payments");
}
export async function approvePayment(form: FormData) { await reviewPayment(form, true); }
export async function rejectPayment(form: FormData) { await reviewPayment(form, false); }

export async function refundPayment(form: FormData) {
  const supabase = await admin();
  const { error } = await supabase.rpc("refund_payment", { p_payment: String(form.get("id")), p_note: String(form.get("note") ?? "") || null });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/payments");
}

export async function saveQuestion(form: FormData) {
  const supabase = await admin();
  const id = String(form.get("id") ?? "");
  const row = {
    test_id: String(form.get("test_id")), subject: String(form.get("subject")).trim(), topic: String(form.get("topic") ?? "").trim(),
    syllabus_version: String(form.get("syllabus_version") ?? "").trim(), source_type: String(form.get("source_type") ?? "original"),
    difficulty: form.get("difficulty") ? Number(form.get("difficulty")) : null,
    body: String(form.get("body")).trim(), options: [0, 1, 2, 3].map((i) => String(form.get(`option${i}`)).trim()),
    correct: Number(form.get("correct")), explanation: String(form.get("explanation") ?? "").trim(),
    is_premium: form.get("is_premium") === "on", published: form.get("published") === "on", updated_at: new Date().toISOString(),
  };
  if (!row.subject || !row.body || row.options.some((o) => !o)) throw new Error("Fill in the subject, question and all four options.");
  const { error } = id ? await supabase.from("questions").update(row).eq("id", id) : await supabase.from("questions").insert(row);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/questions");
  redirect(`/admin/questions?saved=1&test=${row.test_id}`);
}

async function resolveReport(form: FormData, status: "fixed" | "dismissed") {
  const supabase = await admin();
  const { error } = await supabase.from("question_reports").update({
    status, resolution_note: String(form.get("note") ?? ""), resolved_at: new Date().toISOString(),
  }).eq("id", String(form.get("id")));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/reports");
}
export async function markReportFixed(form: FormData) { await resolveReport(form, "fixed"); }
export async function dismissReport(form: FormData) { await resolveReport(form, "dismissed"); }

export async function addEvent(form: FormData) {
  const supabase = await admin();
  const { error } = await supabase.from("test_events").insert({
    test_id: String(form.get("test_id")), date: String(form.get("date")), type: String(form.get("type")),
    title: String(form.get("title")).trim(), official: form.get("official") === "on", source: String(form.get("source") ?? "").trim(),
  });
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

export async function deleteEvent(form: FormData) {
  const supabase = await admin();
  const { error } = await supabase.from("test_events").delete().eq("id", Number(form.get("id")));
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

export async function saveTestNote(form: FormData) {
  const supabase = await admin();
  const { error } = await supabase.from("tests").update({ date_note: String(form.get("date_note") ?? "").trim() }).eq("id", String(form.get("id")));
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

export async function savePlan(form: FormData) {
  const supabase = await admin();
  const { error } = await supabase.from("plans").update({
    name: String(form.get("name")).trim(), price_pkr: Number(form.get("price_pkr")),
    valid_until: String(form.get("valid_until") ?? "") || null, days: form.get("days") ? Number(form.get("days")) : null,
    active: form.get("active") === "on", featured: form.get("featured") === "on",
  }).eq("id", String(form.get("id")));
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

export async function saveSettings(form: FormData) {
  const supabase = await admin();
  const methods = ["easypaisa", "jazzcash", "raast", "bank"] as const;
  const titles = { easypaisa: "Easypaisa", jazzcash: "JazzCash", raast: "Raast", bank: "Bank transfer" };
  const accounts: Record<string, Record<string, string>> = {};
  for (const m of methods) {
    const number = String(form.get(`${m}_number`) ?? "").trim();
    if (!number) continue;   // leave a method empty to hide it at checkout
    accounts[m] = { title: titles[m], account_name: String(form.get(`${m}_name`) ?? "").trim(), account_number: number };
    if (m === "bank") accounts[m].bank_name = String(form.get("bank_bank") ?? "").trim();
  }
  const limit = Math.max(0, Math.min(500, Number(form.get("free_daily_questions") ?? 25)));
  const { error } = await supabase.from("app_settings").upsert([
    { key: "payment_accounts", value: accounts }, { key: "free_daily_questions", value: limit },
  ]);
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

export async function markMessage(form: FormData) {
  const supabase = await admin();
  const { error } = await supabase.from("contact_messages").update({ handled: form.get("handled") === "true" }).eq("id", String(form.get("id")));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/messages");
}

export async function addNews(form: FormData) {
  const supabase = await admin();
  const kind = String(form.get("kind"));
  const source = String(form.get("source_url") ?? "").trim();
  if (source && !/^https?:\/\//i.test(source)) throw new Error("The source link must start with https://");
  const { error } = await supabase.from("news_posts").insert({
    title: String(form.get("title") ?? "").trim(), body: String(form.get("body") ?? "").trim(),
    kind: ["verified", "update", "rumour"].includes(kind) ? kind : "update",
    test_id: String(form.get("test_id") ?? "") || null, source_url: source,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

export async function deleteNews(form: FormData) {
  const supabase = await admin();
  const { error } = await supabase.from("news_posts").delete().eq("id", String(form.get("id")));
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}
