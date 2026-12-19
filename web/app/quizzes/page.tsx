import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getTests } from "@/lib/data";
import { formatDateTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import QuizPicker from "./QuizPicker";

export const metadata: Metadata = { title: "Practice Quizzes and Mock Tests", description: "Explained practice MCQs and timed mock tests in the real MDCAT, ECAT and NUST NET formats." };

type Format = { duration_min: number; sections: { count: number }[] } | null;

export default async function QuizzesPage({ searchParams }: { searchParams: Promise<{ test?: string }> }) {
  const [{ test }, session, tests] = await Promise.all([searchParams, getSession(), getTests()]);
  const supabase = await createClient();
  const { data: counts } = await supabase.rpc("question_counts");
  const usage = session ? (await supabase.rpc("my_daily_usage")).data as { limit: number; used: number; free_mocks_used: string[] } : null;
  const access = session ? await Promise.all(tests.map((t) => supabase.rpc("has_access", { p_test: t.id }).then((r) => Boolean(r.data)))) : [];
  const recent = session ? (await supabase.from("quiz_attempts").select("id, test_id, mode, score, total, started_at, submitted_at")
    .order("started_at", { ascending: false }).limit(8)).data ?? [] : [];
  const isAdmin = session?.profile?.role === "admin";

  const withQuestions = tests.filter((t) => (counts ?? []).some((c: { test_id: string }) => c.test_id === t.id));
  const infos = withQuestions.map((t) => {
    const fmt = t.mock_format as Format;
    return {
      id: t.id, name: t.name, hasAccess: isAdmin || access[tests.indexOf(t)] || false,
      freeMockUsed: usage?.free_mocks_used?.includes(t.id) ?? false,
      mockMinutes: fmt?.duration_min ?? null, mockQuestions: fmt ? fmt.sections.reduce((n, s) => n + s.count, 0) : null,
    };
  });

  return (
    <>
      <div className="page-head"><div className="container"><h1>Quizzes &amp; Mock Tests</h1><p>Practise with instant explanations, or sit a timed mock in the real paper format and see your rank.</p></div></div>
      <section className="container">
        <h2>Start a quiz</h2>
        <QuizPicker tests={infos} counts={counts ?? []} initialTest={test ?? ""} signedIn={Boolean(session)}
          remaining={usage ? Math.max(0, usage.limit - usage.used) : null} />
      </section>
      {recent.length > 0 && (
        <section className="container">
          <h2>Your recent quizzes</h2>
          <ul className="list-plain card">
            {recent.map((a) => (
              <li key={a.id}>
                <span><strong>{tests.find((t) => t.id === a.test_id)?.name}</strong> · {a.mode === "mock" ? "Mock" : "Practice"}<br /><span className="muted small">{formatDateTime(a.started_at)}</span></span>
                <span>{a.submitted_at ? <>{a.score}/{a.total} · <Link href={`/quiz/${a.id}`}>Review</Link></> : <Link href={`/quiz/${a.id}`}>Continue</Link>}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
