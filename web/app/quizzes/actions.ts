"use server";
import { redirect } from "next/navigation";
import { errorCode, friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export type StartState = { message: string; code: string | null } | null;

// Starts a practice quiz or a mock, then opens it.
export async function startQuiz(_prev: StartState, form: FormData): Promise<StartState> {
  const test = String(form.get("test") ?? "");
  const mode = form.get("mode") === "mock" ? "mock" : "practice";
  const subject = String(form.get("subject") ?? "") || null;
  const count = Number(form.get("count") ?? 10) || 10;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/quizzes?test=${test}`)}`);
  const { data, error } = await supabase.rpc("start_quiz", { p_test: test, p_mode: mode, p_count: count, p_subject: subject });
  if (error) return { message: friendlyError(error), code: errorCode(error) };
  redirect(`/quiz/${data.attempt_id}`);
}
