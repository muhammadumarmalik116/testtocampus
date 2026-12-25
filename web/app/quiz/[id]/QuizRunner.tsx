"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import ReportButton from "@/components/ReportButton";
import { MODE_NAMES, type QuizMode, type QuizQuestion } from "@/lib/types";
import { answerPractice, submitAttempt } from "./actions";

type Checked = { chosen: number; correct: number; is_correct: boolean; explanation: string };
type Props = {
  attemptId: string; testName: string; mode: QuizMode; questions: QuizQuestion[];
  startedAt: string; serverNow: number; durationSec: number | null; checked: Record<string, Checked>;
};

const NO_CONNECTION = { ok: false as const, message: "No connection. Your answers are saved on this phone. Check your internet and try again." };
const LETTERS = ["A", "B", "C", "D"];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// Server time minus phone time. Remembered for each page load, because going back to the quiz
// shows the same page again with its old server time.
const gaps = new Map<number, number>();
function gapFor(serverNow: number) {
  if (typeof window === "undefined") return 0;
  if (!gaps.has(serverNow)) gaps.set(serverNow, serverNow - Date.now());
  return gaps.get(serverNow)!;
}

// Runs a quiz. Practice and revision: each answer is checked at once with its explanation.
// Mocks and the daily challenge: answers stay hidden until you submit (or the mock timer reaches zero).
// Answers are kept in this browser too, so a reload does not lose them.
export default function QuizRunner({ attemptId, testName, mode, questions, startedAt, serverNow, durationSec, checked: initialChecked }: Props) {
  const router = useRouter();
  const instant = mode === "practice" || mode === "review";
  const timed = mode === "mock" || mode === "weekly";
  const storeKey = `ttc-attempt-${attemptId}`;
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState<Record<string, Checked>>(initialChecked);
  const [flags, setFlags] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const times = useRef<Record<string, number>>({});
  const shownAt = useRef(Date.now());
  const submitted = useRef(false);
  const triedAt = useRef(0);
  // Phones can have the wrong time, so the mock clock follows the server's.
  const [clockGap] = useState(() => gapFor(serverNow));

  useEffect(() => {
    try { const saved = JSON.parse(localStorage.getItem(storeKey) ?? "{}"); if (saved.answers) setAnswers(saved.answers); if (saved.flags) setFlags(saved.flags); } catch { /* ignore */ }
  }, [storeKey]);
  useEffect(() => {
    try { localStorage.setItem(storeKey, JSON.stringify({ answers, flags })); } catch { /* ignore */ }
  }, [answers, flags, storeKey]);

  // Time spent on each question (sent with the answers, for analytics).
  const noteTime = useCallback(() => {
    const q = questions[index];
    times.current[q.id] = (times.current[q.id] ?? 0) + (Date.now() - shownAt.current);
    shownAt.current = Date.now();
  }, [index, questions]);

  const submit = useCallback(async () => {
    if (submitted.current) return;
    submitted.current = true;
    triedAt.current = Date.now();
    noteTime();
    setBusy(true);
    const payload = questions.map((q) => ({ question_id: q.id, chosen: answers[q.id] ?? checked[q.id]?.chosen ?? null, time_ms: Math.round(times.current[q.id] ?? 0) }));
    const result = await submitAttempt(attemptId, payload).catch(() => NO_CONNECTION);
    if (!result.ok) { submitted.current = false; setBusy(false); setError(result.message ?? "Could not submit."); return; }
    try { localStorage.removeItem(storeKey); } catch { /* ignore */ }
    router.refresh();
  }, [answers, attemptId, checked, noteTime, questions, router, storeKey]);

  // Mock timer: counts down from the server's start time; submits by itself at zero.
  useEffect(() => {
    if (!timed || !durationSec) return;
    const end = new Date(startedAt).getTime() + durationSec * 1000;
    const tick = () => {
      const s = Math.max(0, Math.round((end - Date.now() - clockGap) / 1000));
      setLeft(s);
      if (s === 0 && Date.now() - triedAt.current > 5000) submit();   // tries again every 5 seconds until it arrives
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [timed, durationSec, startedAt, submit, clockGap]);

  const q = questions[index];
  const result = checked[q.id];
  const answeredCount = questions.filter((x) => answers[x.id] !== undefined || checked[x.id]).length;

  function go(to: number) { noteTime(); setIndex(to); setError(""); }

  async function pick(option: number) {
    if (!instant) { setAnswers({ ...answers, [q.id]: option }); return; }
    if (result || busy) return;
    setBusy(true);
    noteTime();
    const res = await answerPractice(attemptId, q.id, option, times.current[q.id] ?? 0).catch(() => NO_CONNECTION);
    setBusy(false);
    setError("");
    if (!res.ok) { setError(res.message); return; }
    setChecked({ ...checked, [q.id]: res.result });
  }

  return (
    <div className="quiz-box">
      <div className="quiz-top">
        <p className="quiz-meta">{testName} · {MODE_NAMES[mode]} · Question {index + 1} of {questions.length}</p>
        {left !== null && <p className={`timer${left < 300 ? " warn" : ""}`} role="timer" aria-live="off"><strong>{clock(left)}</strong> left</p>}
      </div>
      <div className="progress" aria-hidden="true"><div style={{ transform: `scaleX(${answeredCount / questions.length})` }} /></div>

      <article className="card quiz-card" key={q.id}>
        <p className="muted small">{q.subject}{q.topic ? ` · ${q.topic}` : ""}</p>
        <h2 style={{ fontSize: "1.2rem" }}>{q.body}</h2>
        <div role="group" aria-label="Answer options">
          {q.options.map((option, i) => {
            let cls = "option";
            if (result) cls += i === result.correct ? " correct" : i === result.chosen ? " wrong" : "";
            else if (answers[q.id] === i) cls += " selected";
            return (
              <button key={i} type="button" className={cls} disabled={Boolean(result) || busy} aria-pressed={answers[q.id] === i || result?.chosen === i} onClick={() => pick(i)}>
                <span className="bubble" aria-hidden="true">{LETTERS[i]}</span><span><span className="sr-only">{LETTERS[i]}. </span>{option}</span>
              </button>
            );
          })}
        </div>
        {result && (
          <div className={`review ${result.is_correct ? "right" : "wrong"} card`} aria-live="polite">
            <p><strong>{result.is_correct ? "Correct!" : `Not quite. The answer is ${LETTERS[result.correct]}.`}</strong> {result.explanation}</p>
          </div>
        )}
        <ReportButton key={q.id} questionId={q.id} />
      </article>

      {error && <p className="alert bad" role="alert">{error}</p>}

      <div className="row">
        <button type="button" className="btn outline" disabled={index === 0} onClick={() => go(index - 1)}>Previous</button>
        {index < questions.length - 1 && <button type="button" className="btn" onClick={() => go(index + 1)}>Next</button>}
        {timed && (
          <button type="button" className="btn outline" onClick={() => setFlags(flags.includes(q.id) ? flags.filter((x) => x !== q.id) : [...flags, q.id])}>
            {flags.includes(q.id) ? "Unflag" : "Flag for review"}
          </button>
        )}
        <button type="button" className="btn" disabled={busy}
          onClick={() => { if (instant || answeredCount === questions.length || confirm(`You have ${questions.length - answeredCount} unanswered questions. Submit anyway?`)) submit(); }}>
          {busy && submitted.current ? "Submitting…" : timed ? "Submit mock" : mode === "daily" ? "Submit challenge" : "Finish"}
        </button>
      </div>

      <nav className="jump" aria-label="Jump to question">
        {questions.map((x, i) => (
          <button key={x.id} type="button" onClick={() => go(i)} aria-label={`Question ${i + 1}`} aria-current={i === index ? "step" : undefined}
            className={[answers[x.id] !== undefined || checked[x.id] ? "done" : "", flags.includes(x.id) ? "flagged" : "", i === index ? "here" : ""].join(" ").trim()}>
            {i + 1}
          </button>
        ))}
      </nav>
    </div>
  );
}
