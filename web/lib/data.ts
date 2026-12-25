import { cache } from "react";
import { todayInPakistan } from "./dates";
import { liveClient, must, publicClient } from "./supabase/public";
import type { Plan, Test, TestEvent, WeeklyWindow } from "./types";

// Read-only content used by the public pages: the same for every visitor, read again every
// 5 minutes and right after an admin saves a change. `cache` also shares it within one request.
export const getTests = cache(async (): Promise<Test[]> => must(await publicClient().from("tests").select("*").order("sort")) ?? []);

export const getTest = cache(async (id: string): Promise<Test | null> => (await getTests()).find((t) => t.id === id) ?? null);

// Events from today onwards (Pakistan time), nearest first.
export const getUpcomingEvents = cache(async (testId?: string): Promise<TestEvent[]> => {
  let query = publicClient().from("test_events").select("*").gte("date", todayInPakistan()).order("date").order("id");
  if (testId) query = query.eq("test_id", testId);
  return must(await query) ?? [];
});

export const getPlans = cache(async (): Promise<Plan[]> => must(await publicClient().from("plans").select("*").eq("active", true).order("sort")) ?? []);

export type SubjectCount = { test_id: string; subject: string; free: number; total: number };
export const getCounts = cache(async (): Promise<SubjectCount[]> => (must(await publicClient().rpc("question_counts")) ?? []) as SubjectCount[]);

export type SiteStats = { tests: number; questions: number; upcoming: number; reviewed: number };
export const getStats = cache(async (): Promise<SiteStats | null> => must(await publicClient().rpc("site_stats")) as SiteStats | null);

// Tests that have a weekend mock, and this weekend's dates. Pages that open or close the mock ask
// for the live answer; pages that only advertise it use the cached one.
const readWeekly = async (supabase: ReturnType<typeof publicClient>) => {
  const [w, t] = await Promise.all([supabase.rpc("weekly_window"), supabase.rpc("weekly_tests")]);
  return { window: ((must(w) ?? [])[0] ?? null) as WeeklyWindow | null, tests: (must(t) ?? []) as { test_id: string; players: number }[] };
};
export const getWeekly = cache(() => readWeekly(liveClient()));
export const getWeeklyCached = cache(() => readWeekly(publicClient()));

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const data = must(await liveClient().from("app_settings").select("value").eq("key", key).maybeSingle());
  return (data?.value as T) ?? fallback;
}

export const testName = (tests: Test[], id: string) => tests.find((t) => t.id === id)?.name ?? id.toUpperCase();
