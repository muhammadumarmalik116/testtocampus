"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { startQuiz, type StartState } from "./actions";

type Counts = { test_id: string; subject: string; free: number; total: number }[];
type TestInfo = { id: string; name: string; hasAccess: boolean; freeMockUsed: boolean; mockSize: number | null; paper: number | null; mockMinutes: number | null };

export default function QuizPicker({ tests, counts, initialTest, initialMode, signedIn, remaining }: {
  tests: TestInfo[]; counts: Counts; initialTest: string; initialMode: "practice" | "mock"; signedIn: boolean; remaining: number | null;
}) {
  const [test, setTest] = useState(tests.some((t) => t.id === initialTest) ? initialTest : tests[0]?.id ?? "");
  const [mode, setMode] = useState<"practice" | "mock">(initialMode);
  const [state, action, pending] = useActionState<StartState, FormData>(startQuiz, null);
  const info = tests.find((t) => t.id === test);
  const subjects = counts.filter((c) => c.test_id === test);
  const available = subjects.reduce((n, c) => n + (info?.hasAccess ? c.total : c.free), 0);
  const mockLocked = mode === "mock" && info && !info.hasAccess && info.freeMockUsed;

  return (
    <form className="form card" action={action} style={{ maxWidth: 640 }}>
      <label htmlFor="test">Test</label>
      <select id="test" name="test" value={test} onChange={(e) => setTest(e.target.value)}>
        {tests.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>

      <fieldset>
        <legend>Mode</legend>
        <div className="method-tabs">
          <label><input type="radio" name="mode" value="practice" checked={mode === "practice"} onChange={() => setMode("practice")} /> Practice (instant explanations)</label>
          <label><input type="radio" name="mode" value="mock" checked={mode === "mock"} onChange={() => setMode("mock")} /> Timed mock (real format)</label>
        </div>
      </fieldset>

      {mode === "practice" ? (
        <>
          <div className="pair">
            <div>
              <label htmlFor="subject">Subject</label>
              <select id="subject" name="subject" defaultValue="">
                <option value="">All subjects</option>
                {subjects.map((s) => <option key={s.subject} value={s.subject}>{s.subject} ({info?.hasAccess ? s.total : s.free})</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="count">Questions</label>
              <select id="count" name="count" defaultValue="10">
                {[5, 10, 20, 30, 50].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          </div>
          <p className="hint">
            {info?.hasAccess ? `Your pass covers ${info.name}: ${available} questions, no daily limit.`
              : signedIn ? `Free plan: ${remaining ?? 25} questions left today, from ${available} free ${info?.name} questions.`
              : `Sign in free to practise up to 25 questions a day.`}
          </p>
        </>
      ) : (
        <p className="hint">
          {info?.paper && info.mockSize ? (info.mockSize >= info.paper ? `A full ${info.name} paper: ${info.paper} questions in ${info.mockMinutes} minutes, split by subject like the real one. ` : `${info.mockSize} questions in ${info.mockMinutes} minutes, at the real ${info.name} speed (the real paper has ${info.paper}). `) : "A timed paper from the question bank. "}
          {info?.hasAccess ? "Your pass includes unlimited mocks with rank and percentile. Each mock picks questions you have not seen before, then starts repeating."
            : info?.freeMockUsed ? "You have used your free mock for this test." : "Your first mock for each test is free (free questions only)."}
        </p>
      )}

      {state && <p className="alert bad" role="alert">{state.message} {state.code === "premium_required" || state.code === "daily_limit" ? <Link href="/pricing">See passes</Link> : null}</p>}
      {mockLocked ? (
        <Link className="btn" href="/pricing">Unlock unlimited mocks</Link>
      ) : (
        <button className="btn" type="submit" disabled={pending}>{pending ? "Starting…" : signedIn ? "Start" : "Sign in to start"}</button>
      )}
    </form>
  );
}
