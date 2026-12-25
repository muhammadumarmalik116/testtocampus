import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { hasSessionCookie } from "./session-cookie";
import { createClient } from "./supabase/server";
import type { Profile } from "./types";
export { safeNext } from "./safe-next";

// The signed-in user and their profile, or null. Cached for one request.
export const getSession = cache(async () => {
  if (!hasSessionCookie((await cookies()).getAll().map((c) => c.name))) return null;   // signed out: no need to ask Supabase
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  // Supabase could not be reached: show "try again" instead of telling students they are signed out.
  if (error?.name === "AuthRetryableFetchError") throw error;
  if (!user) return null;
  const [{ data: profile }, { data: premium }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single<Profile>(),
    supabase.rpc("is_premium"),
  ]);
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
