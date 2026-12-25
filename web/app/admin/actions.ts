"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { friendlyError } from "@/lib/errors";
import { readQuestions } from "@/lib/import";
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
  revalidatePath("/", "layout");   // question counts and samples are on public pages
  redirect(`/admin/questions?saved=1&test=${row.test_id}`);
}

async function resolveReport(form: FormData, status: "fixed" | "dismissed") {
  const supabase = await admin();
  const { error } = await supabase.from("question_reports").update({
    status, resolution_note: String(form.get("note") ?? ""), resolved_at: new Date().toISOString(),
    is_public: status === "fixed" && form.get("is_public") === "on",
  }).eq("id", String(form.get("id")));
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");   // public corrections page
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

export type FormState = { ok: boolean; message: string } | null;

export async function addReviewer(_prev: FormState, form: FormData): Promise<FormState> {
  const supabase = await admin();
  const email = String(form.get("email") ?? "").trim();
  const { error } = await supabase.rpc("set_reviewer", { p_email: email, p_on: true });
  if (error) return { ok: false, message: friendlyError(error) };
  revalidatePath("/admin/team");
  return { ok: true, message: `${email} can now check questions. Send them the link to the Check questions page.` };
}

export async function removeReviewer(form: FormData) {
  const supabase = await admin();
  const { error } = await supabase.rpc("set_reviewer", { p_email: String(form.get("email")), p_on: false });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/team");
}

export async function addCode(_prev: FormState, form: FormData): Promise<FormState> {
  const supabase = await admin();
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  const percent = Number(form.get("percent"));
  if (!/^[A-Z0-9]{3,20}$/.test(code)) return { ok: false, message: "A code is 3 to 20 letters and numbers, with no spaces." };
  if (!Number.isInteger(percent) || percent < 1 || percent > 90) return { ok: false, message: "The discount must be 1 to 90 percent." };
  const { error } = await supabase.from("promo_codes").insert({
    code, percent, label: String(form.get("label") ?? "").trim(),
    max_uses: form.get("max_uses") ? Number(form.get("max_uses")) : null, expires_on: String(form.get("expires_on") ?? "") || null,
  });
  if (error) return { ok: false, message: error.code === "23505" ? "That code already exists." : "The code could not be saved. Check the numbers and try again." };
  revalidatePath("/admin/codes");
  return { ok: true, message: `Code ${code} is ready.` };
}

export async function toggleCode(form: FormData) {
  const supabase = await admin();
  const { error } = await supabase.from("promo_codes").update({ active: form.get("active") === "true" }).eq("code", String(form.get("code")));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/codes");
}

// Adds questions from a CSV file. Nothing is saved unless every row is right, and questions the
// bank already has for that test are left out.
export async function importQuestions(_prev: FormState, form: FormData): Promise<FormState> {
  const supabase = await admin();
  const { data: tests } = await supabase.from("tests").select("id");
  const { rows, errors } = readQuestions(String(form.get("csv") ?? ""), (tests ?? []).map((t) => t.id));
  if (errors.length) return { ok: false, message: errors.slice(0, 5).join(" ") };
  if (!rows.length) return { ok: false, message: "There are no questions in the file." };
  const key = (q: { test_id: string; body: string; options: string[] }) => JSON.stringify([q.test_id, q.body, q.options]);
  const known = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("questions").select("test_id, body, options").in("test_id", [...new Set(rows.map((r) => r.test_id))])
      .order("id").range(from, from + 999);
    if (error) return { ok: false, message: "The question bank could not be read. Please try again." };
    data.forEach((q) => known.add(key(q)));
    if (data.length < 1000) break;
  }
  const fresh = rows.filter((r) => !known.has(key(r)));
  const published = form.get("published") === "on";
  if (fresh.length) {
    const { error } = await supabase.from("questions").insert(fresh.map((r) => ({ ...r, published })));
    if (error) return { ok: false, message: "The questions could not be saved, so none were added. Please try again." };
  }
  revalidatePath("/", "layout");   // question counts and samples are on public pages
  const same = rows.length - fresh.length;
  return { ok: true, message: `${fresh.length} question${fresh.length === 1 ? "" : "s"} added${same ? `, ${same} already in the bank` : ""}.${published || !fresh.length ? "" : " They are hidden until you publish them."}` };
}
