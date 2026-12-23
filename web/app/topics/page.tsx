import type { Metadata } from "next";
import Link from "next/link";
import StartButton from "@/components/StartButton";
import { requireUser } from "@/lib/auth";
import { getCounts, getTests } from "@/lib/data";
import type { TopicStat } from "@/lib/plan";
import { createClient } from "@/lib/supabase/server";
import { startTopic } from "../quizzes/actions";

export const metadata: Metadata = { title: "Practise by topic", robots: { index: false } };

// Every topic of one test with the student's own accuracy, so weak ones are easy to find and fix.
export default async function Topics({ searchParams }: { searchParams: Promise<{ test?: string }> }) {
  const { test: asked } = await searchParams;
  const session = await requireUser(`/topics${asked ? `?test=${encodeURIComponent(asked)}` : ""}`);
  const [tests, counts] = await Promise.all([getTests(), getCounts()]);
  const ready = tests.filter((t) => counts.some((c) => c.test_id === t.id));
  const test = ready.find((t) => t.id === asked) ?? ready.find((t) => session.profile?.target_tests.includes(t.id)) ?? ready[0];
  if (!test) return <section className="container"><h1>Practise by topic</h1><p className="card empty">Topics appear once the question bank is ready.</p></section>;
  const supabase = await createClient();
  const [{ data }, { data: pass }] = await Promise.all([supabase.rpc("my_topics", { p_test: test.id }), supabase.rpc("has_access", { p_test: test.id })]);
  const access = Boolean(pass) || session.profile?.role === "admin";
  const topics = (data ?? []) as TopicStat[];
  const subjects = [...new Set(topics.map((t) => t.subject))];

  return (
    <>
      <div className="page-head"><div className="container"><h1>Practise by topic</h1><p>Pick one topic, answer up to 10 questions and read why each answer is right.</p></div></div>
      <section className="container">
        <nav className="chips" aria-label="Choose a test">
          {ready.map((t) => <Link key={t.id} className="chip" href={`/topics?test=${t.id}`} aria-current={t.id === test.id ? "page" : undefined}>{t.name}</Link>)}
        </nav>
        {subjects.length === 0 && <p className="card empty" style={{ marginTop: "1rem" }}>Questions for {test.name} are not sorted by topic yet. <Link href={`/quizzes?test=${test.id}`}>Practise by subject</Link></p>}
        {subjects.map((s) => (
          <div key={s} style={{ marginTop: "2rem" }}>
            <h2>{s}</h2>
            <ul className="topic-grid">
              {topics.filter((t) => t.subject === s).map((t) => {
                const p = t.answered ? Math.round((t.correct / t.answered) * 100) : null;
                const n = access ? t.questions : t.free;
                return (
                  <li key={t.topic} className="card topic-card">
                    <h3>{t.topic}</h3>
                    <p className="muted small">{p === null ? "Not tried yet" : `${p}% right of ${t.answered} answered`} · {access ? `${n} question${n === 1 ? "" : "s"}` : `${n} free of ${t.questions}`}</p>
                    <div className={`meter${p === null ? "" : p < 40 ? " bad" : p < 70 ? " weak" : ""}`} aria-hidden="true"><span style={{ ["--w" as string]: `${p ?? 0}%` }} /></div>
                    {n > 0 ? <StartButton action={startTopic} fields={{ test: test.id, subject: t.subject, topic: t.topic }} label="Practise" name={`Practise ${t.topic}`} small outline />
                      : <Link className="btn small outline" href="/pricing" aria-label={`Unlock ${t.topic}`}>Unlock</Link>}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
    </>
  );
}
