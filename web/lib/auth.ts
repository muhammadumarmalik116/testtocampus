import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "./supabase/server";
import type { Profile } from "./types";

// The signed-in user and their profile, or null. Cached for one request.
export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single<Profile>();
  const { data: premium } = await supabase.rpc("is_premium");
  return { user, profile, premium: Boolean(premium) || profile?.role === "admin" };
});

// For pages that need an account: sends signed-out visitors to the login page,
// which brings them back to `next` afterwards.
export async function requireUser(next: string) {
  const session = await getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(next)}`);
  return session;
}

// For admin pages: signed-out visitors go to login, other students see "not found".
export async function requireAdmin(next: string) {
  const session = await requireUser(next);
  if (session.profile?.role !== "admin") notFound();
  return session;
}

// For the question-checking page: teachers added as reviewers, and admins.
export async function requireReviewer(next: string) {
  const session = await requireUser(next);
  if (session.profile?.role !== "admin" && session.profile?.role !== "reviewer") notFound();
  return session;
}

// Only allow coming back to our own pages after login (never to another website).
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}
