"use server";
import { redirect } from "next/navigation";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export type DailyState = { message: string } | null;

// Opens today's challenge for a test (or the student's finished one, to see the result).
export async function startDaily(_prev: DailyState, form: FormData): Promise<DailyState> {
  const test = String(form.get("test") ?? "");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/daily?test=${test}`)}`);
  const { data, error } = await supabase.rpc("start_daily", { p_test: test });
  if (error) return { message: friendlyError(error) };
  redirect(`/quiz/${data.attempt_id}`);
}
