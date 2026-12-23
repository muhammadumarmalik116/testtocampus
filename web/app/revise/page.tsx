import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getTests, testName } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import ReviseButton from "./ReviseButton";

export const metadata: Metadata = { title: "Smart revision", robots: { index: false } };

type Summary = { due: number; learning: number; mastered: number; due_by_test: Record<string, number> };
const BOXES = ["Tomorrow", "After 3 days", "After 7 days", "After 14 days", "Mastered"];

// Spaced revision: every wrong answer comes back on a schedule until it is mastered.
export default async function Revise() {
  await requireUser("/revise");
  const supabase = await createClient();
  const [tests, { data }] = await Promise.all([getTests(), supabase.rpc("my_review_summary")]);
  const s = (data ?? { due: 0, learning: 0, mastered: 0, due_by_test: {} }) as Summary;
  const dueTests = Object.entries(s.due_by_test).sort((a, b) => b[1] - a[1]);
  const total = s.learning + s.mastered;

  return (
    <>
      <div className="page-head"><div className="container">
        <h1>Smart revision</h1>
        <p>Every question you get wrong comes back after 1, 3, 7 and 14 days. Get it right each time and it is mastered. Revision is free and does not use your daily questions.</p>
      </div></div>

      <section className="container dash-grid">
        <div className="card kpi"><strong>{s.due}</strong><span>due today</span></div>
        <div className="card kpi"><strong>{s.learning}</strong><span>still learning</span></div>
        <div className="card kpi"><strong>{s.mastered}</strong><span>mastered</span></div>
        <div className="card kpi"><strong>{total ? Math.round((s.mastered / total) * 100) : 0}%</strong><span>of your mistakes fixed</span></div>
      </section>

      <section className="container">
        <h2>Due today</h2>
        {dueTests.length === 0 ? (
          <div className="card empty">
            <p>{total ? "All caught up. Come back tomorrow for the next round." : "Nothing here yet. When you get a question wrong, it will come back here tomorrow."}</p>
            <p className="row" style={{ justifyContent: "center" }}><Link className="btn" href="/daily">Take today&apos;s challenge</Link><Link className="btn outline" href="/quizzes">Practise</Link></p>
          </div>
        ) : (
          <div className="grid-2">
            {dueTests.map(([test, n]) => (
              <article key={test} className="card">
                <h3>{testName(tests, test)}</h3>
                <p className="muted">{n} question{n === 1 ? "" : "s"} due</p>
                <ReviseButton test={test} due={n} />
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="container">
        <h2>How it works</h2>
        <ol className="steps-row">
          {BOXES.map((b, i) => <li key={b} className="card"><strong>{i === 4 ? "✓" : i + 1}</strong><span>{b}</span></li>)}
        </ol>
        <p className="muted small">Spaced practice is one of the best-tested ways to remember what you study: reviewing a little, just before you forget, beats re-reading. A wrong answer at any step starts that question again from tomorrow.</p>
      </section>
    </>
  );
}
