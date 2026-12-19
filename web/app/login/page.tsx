import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession, safeNext } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const target = safeNext(next);
  if (await getSession()) redirect(target);
  return (
    <>
      <div className="page-head"><div className="container"><h1>Sign in or create an account</h1><p>Free accounts get 25 explained practice questions a day, one full mock per test, and saved progress on every device.</p></div></div>
      <section className="container">
        <div className="card auth-card">
          <h2 className="sr-only">Sign in</h2>
          <LoginForm next={target} error={error} />
          <p className="muted small" style={{ marginTop: "1rem" }}>By continuing you agree to our <a href="/terms">terms</a> and <a href="/privacy">privacy policy</a>.</p>
        </div>
      </section>
    </>
  );
}
