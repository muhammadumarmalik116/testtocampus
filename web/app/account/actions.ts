"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ProfileState = { ok: boolean; message: string } | null;

export async function updateProfile(_prev: ProfileState, form: FormData): Promise<ProfileState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please sign in again." };
  const fullName = String(form.get("full_name") ?? "").trim().slice(0, 100);
  const city = String(form.get("city") ?? "").trim().slice(0, 60);
  const { data: tests } = await supabase.from("tests").select("id");
  const valid = new Set((tests ?? []).map((t) => t.id));
  const targets = form.getAll("target_tests").map(String).filter((id) => valid.has(id));
  const goal = Math.min(200, Math.max(5, Number(form.get("daily_goal") ?? 20) || 20));
  const { error } = await supabase.from("profiles").update({ full_name: fullName, city, target_tests: targets, daily_goal: goal }).eq("id", user.id);
  if (error) return { ok: false, message: "Could not save. Please try again." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved." };
}
