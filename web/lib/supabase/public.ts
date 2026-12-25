import { createClient } from "@supabase/supabase-js";
import { env } from "./server";

// Supabase client for public content (tests, dates, news, prices). It never reads cookies, so a page
// that only uses this client is the same for everyone and can be kept in the CDN cache.
// Do not use it for anything that depends on who is asking.
export const PUBLIC_TTL = 300;   // seconds before cached content is read again

const make = (init: RequestInit & { next?: { revalidate: number } }) => createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { fetch: (url, options) => fetch(url, { ...options, ...init, signal: AbortSignal.timeout(10_000) }) },
});

export const publicClient = () => make({ next: { revalidate: PUBLIC_TTL } });
export const liveClient = () => make({ cache: "no-store" });   // public, but must be right this second

// Database errors must not turn into an empty page: throwing makes Next.js keep serving the last
// good copy of a cached page, or show the "try again" page.
export function must<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(`Could not read public content: ${error.message}`);
  return data;
}
