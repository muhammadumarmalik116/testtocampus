"use server";
import { redirect } from "next/navigation";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export type ReviseState = { message: string } | null;

// Starts a revision quiz with this test's questions that are due today.
export async function startReview(_prev: ReviseState, form: FormData): Promise<ReviseState> {
  const test = String(form.get("test") ?? "");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_quiz", { p_test: test, p_mode: "review", p_count: 20 });
  if (error) return { message: friendlyError(error) };
  redirect(`/quiz/${data.attempt_id}`);
}
