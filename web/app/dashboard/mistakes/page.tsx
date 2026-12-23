import type { Metadata } from "next";
import Link from "next/link";
import ReportButton from "@/components/ReportButton";
import { requireUser } from "@/lib/auth";
import { getTests, testName } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mistake notebook", robots: { index: false } };

const LETTERS = ["A", "B", "C", "D"];
type Mistake = { question_id: string; test_id: string; subject: string; body: string; options: string[]; chosen: number | null; correct: number; explanation: string };

// Questions whose latest answer was wrong. Free accounts see the latest 10.
export default async function Mistakes() {
  const session = await requireUser("/dashboard/mistakes");
  const supabase = await createClient();
  const limit = session.premium ? 200 : 10;
  const [tests, { data }] = await Promise.all([getTests(), supabase.rpc("my_mistakes", { p_limit: limit })]);
  const mistakes = (data ?? []) as Mistake[];

  return (
    <>
      <div className="page-head"><div className="container"><h1>Mistake notebook</h1><p>Questions you last got wrong. Read the explanation, then practise them again until they leave this list.</p></div></div>
      <section className="container">
        <h2 className="sr-only">Your mistakes</h2>
        {!session.premium && <p className="alert info">Free accounts see the latest 10 mistakes. <Link href="/pricing">A pass shows all of them.</Link></p>}
        {mistakes.length === 0 && <p className="card empty">No mistakes to review. <Link href="/quizzes">Take a quiz</Link></p>}
        {mistakes.map((m) => (
          <article key={m.question_id} className="card review wrong">
            <p className="muted small">{testName(tests, m.test_id)} · {m.subject}</p>
            <h3>{m.body}</h3>
            <p>You answered: <strong>{m.chosen === null ? "Not answered" : `${LETTERS[m.chosen]}. ${m.options[m.chosen]}`}</strong><br />
              Correct answer: <strong>{LETTERS[m.correct]}. {m.options[m.correct]}</strong></p>
            {m.explanation && <p className="muted">{m.explanation}</p>}
            <ReportButton questionId={m.question_id} />
          </article>
        ))}
      </section>
    </>
  );
}
