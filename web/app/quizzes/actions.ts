"use server";
import { redirect } from "next/navigation";
import { errorCode, friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export type StartState = { message: string; code: string | null } | null;

// Opens an attempt made by one of the start_* database functions, sending signed-out visitors to
// the login page first.
async function open(fn: string, args: Record<string, unknown>, back: string): Promise<StartState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(back)}`);
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { message: friendlyError(error), code: errorCode(error) };
  redirect(`/quiz/${data.attempt_id}`);
}

export async function startTopic(_prev: StartState, form: FormData): Promise<StartState> {
  const test = String(form.get("test") ?? "");
  return open("start_topic", { p_test: test, p_subject: String(form.get("subject") ?? ""), p_topic: String(form.get("topic") ?? ""),
    p_count: Number(form.get("count") ?? 10) || 10 }, `/topics?test=${test}`);
}

// This weekend's mock (or the student's finished one, to see the result).
export async function startWeekly(_prev: StartState, form: FormData): Promise<StartState> {
  const test = String(form.get("test") ?? "");
  return open("start_weekly", { p_test: test }, `/mock?test=${test}`);
}

// Starts a practice quiz or a mock, then opens it.
export async function startQuiz(_prev: StartState, form: FormData): Promise<StartState> {
  const test = String(form.get("test") ?? "");
  const mode = form.get("mode") === "mock" ? "mock" : "practice";
  const subject = String(form.get("subject") ?? "") || null;
  const count = Number(form.get("count") ?? 10) || 10;
  return open("start_quiz", { p_test: test, p_mode: mode, p_count: count, p_subject: subject }, `/quizzes?test=${test}`);
}
