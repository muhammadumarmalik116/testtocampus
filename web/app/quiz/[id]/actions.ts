"use server";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

type Checked = { question_id: string; chosen: number; correct: number; is_correct: boolean; explanation: string };

export async function answerPractice(attempt: string, question: string, chosen: number, timeMs: number):
  Promise<{ ok: true; result: Checked } | { ok: false; message: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("answer_practice", { p_attempt: attempt, p_question: question, p_chosen: chosen, p_time_ms: Math.round(timeMs) });
  return error ? { ok: false, message: friendlyError(error) } : { ok: true, result: data };
}

export async function submitAttempt(attempt: string, answers: { question_id: string; chosen: number | null; time_ms: number }[]):
  Promise<{ ok: boolean; message?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_attempt", { p_attempt: attempt, p_answers: answers });
  if (error && error.message !== "already_submitted") return { ok: false, message: friendlyError(error) };
  return { ok: true };
}

export async function reportQuestion(question: string, reason: string): Promise<{ ok: boolean; message: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("report_question", { p_question: question, p_reason: reason });
  if (!error) return { ok: true, message: "Thank you. We will check this question." };
  const words: Record<string, string> = { bad_reason: "Please describe the problem in a few words.", too_many_reports: "You have sent many reports today. Thank you!" };
  return { ok: false, message: words[error.message] ?? friendlyError(error) };
}
