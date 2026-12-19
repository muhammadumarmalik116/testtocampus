"use server";
import { createClient } from "@/lib/supabase/server";

export type FormState = { ok: boolean; message: string } | null;

const MESSAGES: Record<string, string> = {
  bad_name: "Please enter your name.",
  bad_email: "Please enter a valid email address.",
  bad_message: "Please write a message of at least 10 characters.",
  too_many_messages: "You have sent several messages already. Please wait a while.",
};

export async function sendMessage(_prev: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("send_contact_message", {
    p_name: String(form.get("name") ?? ""), p_email: String(form.get("email") ?? ""), p_message: String(form.get("message") ?? ""),
  });
  if (error) return { ok: false, message: MESSAGES[error.message] ?? "Could not send. Please try again." };
  return { ok: true, message: "Thank you! Your message has been sent." };
}
