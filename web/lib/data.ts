import { cache } from "react";
import { createClient } from "./supabase/server";
import { todayInPakistan } from "./dates";
import type { Plan, Test, TestEvent } from "./types";

// Read-only content used by the public pages. Each is cached for one request.
export const getTests = cache(async (): Promise<Test[]> => {
  const supabase = await createClient();
  const { data } = await supabase.from("tests").select("*").order("sort");
  return data ?? [];
});

export const getTest = cache(async (id: string): Promise<Test | null> => {
  const supabase = await createClient();
  const { data } = await supabase.from("tests").select("*").eq("id", id).maybeSingle<Test>();
  return data;
});

// Events from today onwards (Pakistan time), nearest first.
export const getUpcomingEvents = cache(async (testId?: string): Promise<TestEvent[]> => {
  const supabase = await createClient();
  let query = supabase.from("test_events").select("*").gte("date", todayInPakistan()).order("date").order("id");
  if (testId) query = query.eq("test_id", testId);
  const { data } = await query;
  return data ?? [];
});

export const getPlans = cache(async (): Promise<Plan[]> => {
  const supabase = await createClient();
  const { data } = await supabase.from("plans").select("*").eq("active", true).order("sort");
  return data ?? [];
});

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const supabase = await createClient();
  const { data } = await supabase.from("app_settings").select("value").eq("key", key).maybeSingle();
  return (data?.value as T) ?? fallback;
}

export const testName = (tests: Test[], id: string) => tests.find((t) => t.id === id)?.name ?? id.toUpperCase();
