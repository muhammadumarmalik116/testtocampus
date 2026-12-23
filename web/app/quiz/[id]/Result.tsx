import Link from "next/link";
import ReportButton from "@/components/ReportButton";
import ShareButton from "@/components/ShareButton";
import { MODE_NAMES, type AttemptResult } from "@/lib/types";
import { formatDay } from "@/lib/dates";

const LETTERS = ["A", "B", "C", "D"];
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://testtocampus.netlify.app";
const clock = (s: number) => `${Math.floor(s / 60)}m ${s % 60}s`;

// The marked quiz: score ring, rank for mocks, subject breakdown and every answer explained.
export default function Result({ r, testName, hasAccess, answersOn }: { r: AttemptResult; testName: string; hasAccess: boolean; answersOn?: string }) {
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
        <p className="muted">{testName} · {MODE_NAMES[r.mode]}{(r.mode === "daily" || r.mode === "weekly") && r.seconds !== undefined ? ` · ${clock(r.seconds)}` : ""}</p>
        {r.mode === "mock" && r.rank && (
          <p style={{ marginTop: ".6rem" }}>
            <strong>Rank {r.rank}</strong> of {r.ranked_students} students who took a {testName} mock
            {r.percentile !== null && r.percentile !== undefined && <> · better than <strong>{r.percentile}%</strong> of them</>}
          </p>
        )}
        {r.mode === "daily" && r.rank && (
          <p style={{ marginTop: ".6rem" }}>
            <strong>Rank {r.rank}</strong> of {r.ranked_students} in today&apos;s {testName} challenge so far
            {r.percentile !== null && r.percentile !== undefined && <> · better than <strong>{r.percentile}%</strong></>}
          </p>
        )}
        {r.mode === "weekly" && r.rank && (
          <p style={{ marginTop: ".6rem" }}>
            <strong>Rank {r.rank}</strong> of {r.ranked_students} in the {testName} weekend mock{r.locked ? " so far" : ""}
            {r.percentile !== null && r.percentile !== undefined && <> · better than <strong>{r.percentile}%</strong></>}
          </p>
        )}
        {r.mode === "weekly" && !r.rank && <p className="muted" style={{ marginTop: ".6rem" }}>This paper was handed in after the time limit, so it is not ranked.</p>}
        {r.results.some((x) => !x.is_correct && x.chosen !== null) && (
          <p className="small muted" style={{ marginTop: ".6rem" }}>Questions you got wrong are in <Link href="/revise">Smart revision</Link>. They come back tomorrow, then after 3, 7 and 14 days.</p>
        )}
        <div className="row">
          {r.mode === "daily" ? (
            <>
              <Link className="btn" href={`/daily?test=${r.test_id}`}>See the leaderboard</Link>
              <ShareButton label="Challenge a friend" url={`${SITE}/daily?test=${r.test_id}`}
                text={`I scored ${r.score}/${r.total} on today's ${testName} Daily Challenge on Test to Campus. Can you beat me?`} />
            </>
          ) : r.mode === "weekly" ? (
            <>
              <Link className="btn" href={`/mock?test=${r.test_id}`}>See the leaderboard</Link>
              <ShareButton label="Challenge a friend" url={`${SITE}/mock?test=${r.test_id}`}
                text={`I scored ${r.score}/${r.total} in this weekend's ${testName} mock on Test to Campus. Can you beat me?`} />
            </>
          ) : r.mode === "review" ? (
            <Link className="btn" href="/revise">Back to revision</Link>
          ) : (
            <Link className="btn" href={`/quizzes?test=${r.test_id}`}>Try another</Link>
          )}
          <Link className="btn outline" href="/dashboard/mistakes">Mistake notebook</Link>
          {!hasAccess && <Link className="btn outline" href="/pricing">Unlock unlimited practice</Link>}
        </div>
      </div>

      {r.locked ? (
        <div className="card" style={{ marginTop: "1rem" }}>
          <h2 style={{ fontSize: "1.2rem" }}>Answers open when the mock closes</h2>
          <p className="muted">Everyone gets the same paper, so the answers and explanations stay hidden while others are still taking it. Come back to this page{answersOn ? ` from ${formatDay(answersOn)}` : " after the weekend"} to see every question explained.</p>
        </div>
      ) : <>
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
          <p className="muted small">Question {i + 1} · {x.subject}{x.topic ? ` · ${x.topic}` : ""}{x.reviewed && <span className="checked-badge">Checked by a teacher</span>}</p>
          <h3>{x.body}</h3>
          <p>Your answer: <strong>{x.chosen === null ? "Not answered" : `${LETTERS[x.chosen]}. ${x.options[x.chosen]}`}</strong>
            {!x.is_correct && <><br />Correct answer: <strong>{LETTERS[x.correct]}. {x.options[x.correct]}</strong></>}</p>
          {x.explanation && <p className="muted">{x.explanation}</p>}
          <ReportButton questionId={x.question_id} />
        </article>
      ))}
      </>}
    </div>
  );
}
