import type { Metadata } from "next";
import Link from "next/link";
import DateRow from "@/components/DateRow";
import { requireUser } from "@/lib/auth";
import { getTests, getUpcomingEvents, testName } from "@/lib/data";
import { formatDateTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My dashboard", robots: { index: false } };

type Stat = { test_id: string; subject: string; answered: number; correct: number };

export default async function Dashboard() {
  const session = await requireUser("/dashboard");
  const supabase = await createClient();
  const [tests, events, stats, streak, passes, usage, attempts] = await Promise.all([
    getTests(), getUpcomingEvents(),
    supabase.rpc("my_subject_stats").then((r) => (r.data ?? []) as Stat[]),
    supabase.rpc("my_streak").then((r) => (r.data ?? 0) as number),
    supabase.rpc("my_passes").then((r) => r.data ?? []),
    supabase.rpc("my_daily_usage").then((r) => r.data as { limit: number; used: number }),
    supabase.from("quiz_attempts").select("id, test_id, mode, score, total, submitted_at").not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false }).limit(10).then((r) => r.data ?? []),
  ]);
  const profile = session.profile!;
  const targets = profile.target_tests;
  const myEvents = events.filter((e) => targets.length === 0 || targets.includes(e.test_id)).slice(0, 5);
  const answered = stats.reduce((n, s) => n + s.answered, 0);
  const correct = stats.reduce((n, s) => n + s.correct, 0);
  const weakest = stats.filter((s) => s.answered >= 3).sort((a, b) => a.correct / a.answered - b.correct / b.answered).slice(0, 3);

  return (
    <>
      <div className="page-head"><div className="container">
        <h1>{profile.full_name ? `Hi, ${profile.full_name.split(" ")[0]}` : "My dashboard"}</h1>
        <p>{session.premium ? "Your pass is active." : `Free plan: ${Math.max(0, usage.limit - usage.used)} of ${usage.limit} practice questions left today.`}</p>
      </div></div>

      {targets.length === 0 && (
        <section className="container" style={{ paddingBottom: 0 }}>
          <p className="alert info">Tell us which tests you are preparing for, and we will show their dates here. <Link href="/account">Choose your tests</Link></p>
        </section>
      )}

      <section className="container dash-grid">
        <div className="card kpi"><strong>{answered}</strong><span>questions answered</span></div>
        <div className="card kpi"><strong>{answered ? Math.round((correct / answered) * 100) : 0}%</strong><span>accuracy</span></div>
        <div className="card kpi"><strong>{streak}</strong><span>day streak{streak === 1 ? "" : "s"}</span></div>
        <div className="card kpi"><strong>{passes.length ? "Pass" : session.premium ? "Full" : "Free"}</strong><span>{passes.length ? `until ${formatDateTime(passes[0].ends_at)}` : session.premium ? "admin access" : <Link href="/pricing">See passes</Link>}</span></div>
      </section>

      <section className="container dash-grid" style={{ alignItems: "start" }}>
        <div className="card">
          <h2>Subjects</h2>
          {stats.length === 0 ? <p className="muted">Take a quiz to see your strong and weak subjects.</p> : (
            <ul className="bar-list">
              {stats.map((s) => {
                const p = Math.round((s.correct / s.answered) * 100);
                return (
                  <li key={`${s.test_id}-${s.subject}`}>
                    <div className="label"><span>{testName(tests, s.test_id)} · {s.subject}</span><span>{p}% of {s.answered}</span></div>
                    <div className={`meter${p < 40 ? " bad" : p < 70 ? " weak" : ""}`}><span style={{ ["--w" as string]: `${p}%` }} /></div>
                  </li>
                );
              })}
            </ul>
          )}
          {weakest.length > 0 && (
            <p className="hint">Focus next on: {weakest.map((w, i) => (
              <span key={i}>{i > 0 && ", "}<Link href={`/quizzes?test=${w.test_id}`}>{w.subject} ({testName(tests, w.test_id)})</Link></span>
            ))}.</p>
          )}
          <p className="row"><Link className="btn" href="/quizzes">Practise now</Link><Link className="btn outline" href="/dashboard/mistakes">Mistake notebook</Link></p>
        </div>
        <div className="card">
          <h2>Recent quizzes</h2>
          {attempts.length === 0 ? <p className="muted">No quizzes yet.</p> : (
            <ul className="list-plain">
              {attempts.map((a) => (
                <li key={a.id}>
                  <span><strong>{testName(tests, a.test_id)}</strong> · {a.mode === "mock" ? "Mock" : "Practice"}<br /><span className="muted small">{formatDateTime(a.submitted_at!)}</span></span>
                  <span>{a.score}/{a.total} · <Link href={`/quiz/${a.id}`}>Review</Link></span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="container">
        <h2>{targets.length ? "Your next dates" : "Next dates"}</h2>
        {myEvents.length ? myEvents.map((e) => <DateRow key={e.id} e={e} testName={testName(tests, e.test_id)} />)
          : <p className="muted">No upcoming dates for your tests yet.</p>}
      </section>
    </>
  );
}
