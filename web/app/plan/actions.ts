"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { todayInPakistan } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

export type PlanState = { message: string } | null;

export async function savePlan(_prev: PlanState, form: FormData): Promise<PlanState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/plan");
  const exam_date = String(form.get("exam_date") ?? "");
  const daily = Math.round(Number(form.get("daily")));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(exam_date) || exam_date <= todayInPakistan()) return { message: "Choose a test date after today." };
  if (!(daily >= 5 && daily <= 200)) return { message: "Choose between 5 and 200 questions a day." };
  const { error } = await supabase.from("study_plans").upsert({
    user_id: user.id, test_id: String(form.get("test")), exam_date, daily_questions: daily, updated_at: new Date().toISOString(),
  });
  if (error) return { message: "Your plan could not be saved. Please try again." };
  revalidatePath("/plan");
  redirect("/plan");
}
