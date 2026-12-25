import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { SignedInReport } from "@/components/ReportButton";
import { getCounts, getTest } from "@/lib/data";
import { slug } from "@/lib/slug";
import { must, publicClient } from "@/lib/supabase/public";

type Props = { params: Promise<{ test: string; subject: string }> };
type Sample = { id: string; topic: string; body: string; options: string[]; correct: number; explanation: string; reviewed: boolean };
const LETTERS = ["A", "B", "C", "D"];

// Built once and kept in the cache for everyone; built again every 5 minutes and after admin changes.
export const revalidate = 300;
export const generateStaticParams = async () => (await getCounts()).filter((c) => c.free > 0).map((c) => ({ test: c.test_id, subject: slug(c.subject) }));

const find = cache(async (testId: string, subjectSlug: string) => {
  const [test, counts] = await Promise.all([getTest(testId), getCounts()]);
  const mine = counts.filter((c) => c.test_id === testId && c.free > 0);
  const subject = mine.find((c) => slug(c.subject) === subjectSlug);
  return test && subject ? { test, subject, others: mine.filter((c) => c !== subject) } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const hit = await find(p.test, p.subject);
  return hit ? {
    title: `${hit.test.name} ${hit.subject.subject} MCQs with Answers`,
    description: `Free ${hit.test.name} ${hit.subject.subject} sample MCQs with answers and explanations. Practise online, then sit a timed mock.`,
    alternates: { canonical: `/mcqs/${p.test}/${p.subject}` },
  } : {};
}

// Public sample questions with answers: what students find through a web search.
export default async function SampleMcqs({ params }: Props) {
  const p = await params;
  const hit = await find(p.test, p.subject);
  if (!hit) notFound();
  const { test, subject, others } = hit;
  const data = must(await publicClient().rpc("sample_questions", { p_test: test.id, p_subject: subject.subject }));
  const questions = (data ?? []) as Sample[];
  return (
    <>
      <div className="page-head"><div className="container"><h1>{test.name} {subject.subject} MCQs</h1><p>{questions.length} free sample questions. Choose your answer first, then open it to check.</p></div></div>
      <section className="container quiz-box">
        <h2 className="sr-only">Questions</h2>
        {questions.map((q, i) => (
          <article key={q.id} className="card sample">
            <p className="muted small">Question {i + 1}{q.topic && ` · ${q.topic}`}{q.reviewed && <span className="checked-badge">Checked by a teacher</span>}</p>
            <h3>{q.body}</h3>
            <ol className="sample-options">{q.options.map((o, k) => <li key={k}>{o}</li>)}</ol>
            <details><summary>Show the answer<span className="sr-only"> to question {i + 1}</span></summary>
              <p><strong>{LETTERS[q.correct]}. {q.options[q.correct]}</strong></p>{q.explanation && <p className="muted">{q.explanation}</p>}
            </details>
            <SignedInReport questionId={q.id} />
          </article>
        ))}
        <div className="card daily-banner" style={{ marginTop: "1.5rem" }}>
          <div><h2>{subject.total} {test.name} {subject.subject} questions in the full bank</h2><p className="muted">Practise 25 a day free with instant marking, progress by topic and revision of what you got wrong.</p></div>
          <Link className="btn" href={`/quizzes?test=${test.id}`}>Practise {test.name} free</Link>
        </div>
        {others.length > 0 && (
          <nav aria-label={`More ${test.name} subjects`} style={{ marginTop: "2rem" }}>
            <h2>More {test.name} subjects</h2>
            <p className="chips">{others.map((c) => <Link key={c.subject} className="chip" href={`/mcqs/${test.id}/${slug(c.subject)}`}>{c.subject}</Link>)}</p>
          </nav>
        )}
      </section>
    </>
  );
}
