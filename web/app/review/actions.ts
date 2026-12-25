"use server";
import { revalidatePath } from "next/cache";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { ReviewState } from "@/lib/types";

type Reply = { ok: true; state: ReviewState } | { ok: false; message: string };

// The database checks that the caller is a reviewer in both functions.
export async function nextQuestion(test: string, subject: string, skip: string[]): Promise<Reply> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("review_next", { p_test: test || null, p_subject: subject || null, p_skip: skip });
  return error ? { ok: false, message: friendlyError(error) } : { ok: true, state: data as ReviewState };
}

export async function giveVerdict(question: string, right: boolean, note: string, test: string, subject: string, skip: string[]): Promise<Reply> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("review_verdict", { p_question: question, p_ok: right, p_note: note });
  if (!error) revalidatePath("/mcqs/[test]/[subject]", "page");   // a wrong question leaves the public samples at once
  return error ? { ok: false, message: friendlyError(error) } : nextQuestion(test, subject, skip);
}
