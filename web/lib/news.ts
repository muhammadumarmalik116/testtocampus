import { cache } from "react";
import { createClient } from "./supabase/server";
import type { NewsPost } from "./types";

export const NEWS_KINDS: Record<NewsPost["kind"], { label: string; hint: string }> = {
  verified: { label: "Verified", hint: "Confirmed from the official source." },
  update: { label: "Update", hint: "Reported change; check the official source before acting." },
  rumour: { label: "Rumour check", hint: "Going around on social media. Here is what is actually true." },
};

export const getNews = cache(async (limit = 50): Promise<NewsPost[]> => {
  const supabase = await createClient();
  const { data } = await supabase.from("news_posts").select("*").order("published_at", { ascending: false }).limit(limit);
  return data ?? [];
});
