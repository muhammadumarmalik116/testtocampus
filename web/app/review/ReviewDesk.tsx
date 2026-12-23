"use client";
import { useState } from "react";
import type { ReviewState } from "@/lib/types";
import { giveVerdict, nextQuestion } from "./actions";

const LETTERS = ["A", "B", "C", "D"];

// One unchecked question at a time, with big buttons a teacher can use on a phone.
export default function ReviewDesk({ initial, tests, subjects }: { initial: ReviewState; tests: { id: string; name: string }[]; subjects: { test_id: string; subject: string }[] }) {
  const [state, setState] = useState(initial);
  const [test, setTest] = useState("");
  const [subject, setSubject] = useState("");
  const [skip, setSkip] = useState<string[]>([]);
  const [wrong, setWrong] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const q = state.question;
  const names = [...new Set(subjects.filter((s) => !test || s.test_id === test).map((s) => s.subject))].sort();

  async function run(call: Promise<{ ok: true; state: ReviewState } | { ok: false; message: string }>) {
    setBusy(true); setError("");
    try {
      const r = await call;
      if (r.ok) { setState(r.state); setWrong(false); setNote(""); } else setError(r.message);
    } catch { setError("Could not reach the site. Check your connection and try again."); }
    setBusy(false);
  }
  function filter(t: string, s: string) { setTest(t); setSubject(s); setSkip([]); run(nextQuestion(t, s, [])); }
  function skipThis() { const next = [...skip, q!.id]; setSkip(next); run(nextQuestion(test, subject, next)); }
  const total = state.left + state.done;

  return (
    <div className="quiz-box">
      <div className="filters">
        <div><label htmlFor="rt">Test</label><select id="rt" value={test} disabled={busy} onChange={(e) => filter(e.target.value, "")}><option value="">All tests</option>{tests.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
        <div><label htmlFor="rs">Subject</label><select id="rs" value={subject} disabled={busy} onChange={(e) => filter(test, e.target.value)}><option value="">All subjects</option>{names.map((s) => <option key={s}>{s}</option>)}</select></div>
      </div>
      <p className="quiz-meta" aria-live="polite">{state.done} checked · {state.left} left</p>
      <div className="progress" aria-hidden="true"><div style={{ width: `${total ? (state.done / total) * 100 : 0}%` }} /></div>
      {!q ? <p className="card empty">{state.left ? "You skipped the rest. Change the subject, or reload to see them again." : "Every question here has been checked. Thank you!"}</p> : (
        <article className="card">
          <p className="muted small">{q.subject}{q.topic && ` · ${q.topic}`} · used in {q.tests.map((id) => tests.find((t) => t.id === id)?.name ?? id).join(", ")}</p>
          <h2 style={{ fontSize: "1.2rem" }}>{q.body}</h2>
          <ul className="check-options">{q.options.map((o, i) => <li key={i} className={i === q.correct ? "option correct" : "option"}><strong>{LETTERS[i]}.</strong> {o}{i === q.correct && <span className="small"> (our answer)</span>}</li>)}</ul>
          <p><strong>Explanation:</strong> {q.explanation || "None written."}</p>
          {wrong ? (
            <>
              <label htmlFor="note">What is wrong?</label>
              <textarea id="note" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. C is also correct because…" />
              <p className="hint">The question is hidden from students as soon as you send this, until the admin fixes it.</p>
              <p className="row"><button type="button" className="btn danger" disabled={busy} onClick={() => run(giveVerdict(q.id, false, note, test, subject, skip))}>Send and hide it</button><button type="button" className="btn outline" onClick={() => setWrong(false)}>Cancel</button></p>
            </>
          ) : (
            <p className="row verdict"><button type="button" className="btn" disabled={busy} onClick={() => run(giveVerdict(q.id, true, "", test, subject, skip))}>It is correct</button><button type="button" className="btn outline" disabled={busy} onClick={() => setWrong(true)}>Something is wrong</button><button type="button" className="btn outline" disabled={busy} onClick={skipThis}>Skip</button></p>
          )}
          {error && <p className="alert bad" role="alert">{error}</p>}
        </article>
      )}
    </div>
  );
}
