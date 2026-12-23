import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { slug } from "@/lib/slug";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/tests", "/dates", "/quizzes", "/daily", "/mock", "/mcqs", "/news", "/corrections", "/prep", "/calculator", "/pricing", "/about", "/terms", "/privacy"];
  let tests: { id: string }[] = [];
  let samples: { test_id: string; subject: string; free: number }[] = [];
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    tests = (await supabase.from("tests").select("id")).data ?? [];
    samples = ((await supabase.rpc("question_counts")).data ?? []).filter((c: { free: number }) => c.free > 0);
  }
  return [...pages.map((p) => ({ url: `${SITE}${p}` })), ...tests.map((t) => ({ url: `${SITE}/tests/${t.id}` })),
    ...samples.map((c) => ({ url: `${SITE}/mcqs/${c.test_id}/${slug(c.subject)}` }))];
}
export const revalidate = 3600;
