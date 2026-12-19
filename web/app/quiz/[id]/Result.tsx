import Link from "next/link";
import ReportButton from "@/components/ReportButton";
import type { AttemptResult } from "@/lib/types";

const LETTERS = ["A", "B", "C", "D"];

// The marked quiz: score ring, rank for mocks, subject breakdown and every answer explained.
export default function Result({ r, testName, hasAccess }: { r: AttemptResult & { rank?: number; ranked_students?: number; percentile?: number | null }; testName: string; hasAccess: boolean }) {
  const pct = r.total ? Math.round((r.score / r.total) * 100) : 0;
  const bySubject = new Map<string, { right: number; total: number }>();
  for (const x of r.results) {
    const s = bySubject.get(x.subject) ?? { right: 0, total: 0 };
    s.total++; if (x.is_correct) s.right++;
    bySubject.set(x.subject, s);
  }
  const subjects = [...bySubject.entries()].sort((a, b) => a[1].right / a[1].total - b[1].right / b[1].total);

  return (
    <div className="quiz-box">
      <div className="card result-card">
        <div className="score-ring" style={{ ["--p" as string]: pct }}><span>{pct}%</span></div>
        <h2>{r.score} out of {r.total} correct</h2>
        <p className="muted">{testName} · {r.mode === "mock" ? "Timed mock" : "Practice"}</p>
        {r.mode === "mock" && r.rank && (
          <p style={{ marginTop: ".6rem" }}>
            <strong>Rank {r.rank}</strong> of {r.ranked_students} students who took a {testName} mock
            {r.percentile !== null && r.percentile !== undefined && <> · better than <strong>{r.percentile}%</strong> of them</>}
          </p>
        )}
        <div className="row">
          <Link className="btn" href={`/quizzes?test=${r.test_id}`}>Try another</Link>
          <Link className="btn outline" href="/dashboard/mistakes">Mistake notebook</Link>
          {!hasAccess && <Link className="btn outline" href="/pricing">Unlock unlimited practice</Link>}
        </div>
      </div>

      <div className="card" style={{ marginTop: "1rem" }}>
        <h2 style={{ fontSize: "1.2rem" }}>By subject</h2>
        <ul className="bar-list">
          {subjects.map(([name, s]) => {
            const p = Math.round((s.right / s.total) * 100);
            return (
              <li key={name}>
                <div className="label"><span>{name}</span><span>{s.right}/{s.total} · {p}%</span></div>
                <div className={`meter${p < 40 ? " bad" : p < 70 ? " weak" : ""}`}><span style={{ ["--w" as string]: `${p}%` }} /></div>
              </li>
            );
          })}
        </ul>
      </div>

      <h2 style={{ marginTop: "2rem" }}>Review your answers</h2>
      {r.results.map((x, i) => (
        <article key={x.question_id} className={`card review ${x.is_correct ? "right" : "wrong"}`}>
          <p className="muted small">Question {i + 1} · {x.subject}</p>
          <h3>{x.body}</h3>
          <p>Your answer: <strong>{x.chosen === null ? "Not answered" : `${LETTERS[x.chosen]}. ${x.options[x.chosen]}`}</strong>
            {!x.is_correct && <><br />Correct answer: <strong>{LETTERS[x.correct]}. {x.options[x.correct]}</strong></>}</p>
          {x.explanation && <p className="muted">{x.explanation}</p>}
          <ReportButton questionId={x.question_id} />
        </article>
      ))}
    </div>
  );
}
