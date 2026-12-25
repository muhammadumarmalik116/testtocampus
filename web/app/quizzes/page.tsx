import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getCounts, getTests } from "@/lib/data";
import { formatDateTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { MODE_NAMES, type QuizMode } from "@/lib/types";
import QuizPicker from "./QuizPicker";

export const metadata: Metadata = { title: "Practice Quizzes and Mock Tests", description: "Explained practice MCQs and timed mock tests in the real MDCAT, ECAT and NUST NET formats." };

export default async function QuizzesPage({ searchParams }: { searchParams: Promise<{ test?: string; mode?: string }> }) {
  const [{ test, mode }, session, tests, counts] = await Promise.all([searchParams, getSession(), getTests(), getCounts()]);
  const supabase = await createClient();
  const [usage, access, recent] = session ? await Promise.all([
    supabase.rpc("my_daily_usage").then((r) => r.data as { limit: number; used: number; free_mocks_used: string[] } | null),
    Promise.all(tests.map((t) => supabase.rpc("has_access", { p_test: t.id }).then((r) => Boolean(r.data)))),
    supabase.from("quiz_attempts").select("id, test_id, mode, score, total, started_at, submitted_at")
      .order("started_at", { ascending: false }).limit(8).then((r) => r.data ?? []),
  ]) : [null, [], []];
  const isAdmin = session?.profile?.role === "admin";

  const withQuestions = tests.filter((t) => counts.some((c) => c.test_id === t.id));
  const infos = withQuestions.map((t) => {
    const fmt = t.mock_format;
    const hasAccess = isAdmin || access[tests.indexOf(t)] || false;
    // How long a mock can be today: the real paper's sections, as far as the bank fills them.
    const mockSize = fmt?.sections.reduce((n, s) => {
      const c = counts.find((x) => x.test_id === t.id && x.subject === s.subject);
      return n + Math.min(s.count, (hasAccess ? c?.total : c?.free) ?? 0);
    }, 0) ?? null;
    const paper = fmt?.sections.reduce((n, s) => n + s.count, 0) ?? null;
    return {
      id: t.id, name: t.name, hasAccess,
      freeMockUsed: usage?.free_mocks_used?.includes(t.id) ?? false,
      mockSize, paper, mockMinutes: fmt && paper && mockSize ? Math.ceil((fmt.duration_min * mockSize) / paper) : null,
    };
  });

  return (
    <>
      <div className="page-head"><div className="container"><h1>Quizzes &amp; Mock Tests</h1><p>Practise with instant explanations, or sit a timed mock in the real paper format and see your rank.</p></div></div>
      <section className="container">
        <h2>Start a quiz</h2>
        <QuizPicker tests={infos} counts={counts} initialTest={test ?? ""} initialMode={mode === "mock" ? "mock" : "practice"} signedIn={Boolean(session)}
          remaining={usage ? Math.max(0, usage.limit - usage.used) : null} />
        <p className="row"><Link className="btn outline" href={`/topics${test ? `?test=${test}` : ""}`}>Practise by topic</Link><Link className="btn outline" href="/mock">Weekend national mock</Link><Link className="btn outline" href="/plan">Make a study plan</Link></p>
      </section>
      {recent.length > 0 && (
        <section className="container">
          <h2>Your recent quizzes</h2>
          <ul className="list-plain card">
            {recent.map((a) => (
              <li key={a.id}>
                <span><strong>{tests.find((t) => t.id === a.test_id)?.name}</strong> · {MODE_NAMES[a.mode as QuizMode] ?? a.mode}<br /><span className="muted small">{formatDateTime(a.started_at)}</span></span>
                <span>{a.submitted_at ? <>{a.score}/{a.total} · <Link href={`/quiz/${a.id}`}>Review</Link></> : <Link href={`/quiz/${a.id}`}>Continue</Link>}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
