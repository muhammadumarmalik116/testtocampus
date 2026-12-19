import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/tests", "/dates", "/quizzes", "/prep", "/calculator", "/pricing", "/about", "/terms", "/privacy"];
  let tests: { id: string }[] = [];
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    tests = (await supabase.from("tests").select("id")).data ?? [];
  }
  return [...pages.map((p) => ({ url: `${SITE}${p}` })), ...tests.map((t) => ({ url: `${SITE}/tests/${t.id}` }))];
}
export const revalidate = 3600;
