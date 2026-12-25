"use client";
import { useState } from "react";

type Q = { id: string; subject: string; body: string; options: string[]; correct: number; explanation: string; test_name: string };

// One question with instant feedback: green for right, red for wrong.
export default function QuestionOfTheDay({ q }: { q: Q }) {
  const [picked, setPicked] = useState<number | null>(null);
  const done = picked !== null;
  return (
    <div className="card qotd">
      <p className="muted small">{q.test_name} · {q.subject}</p>
      <h3>{q.body}</h3>
      <div className="qotd-options">
        {q.options.map((option, i) => {
          const state = !done ? "" : i === q.correct ? " correct" : i === picked ? " wrong" : "";
          return (
            <button key={i} type="button" className={`option${state}`} disabled={done} onClick={() => setPicked(i)}>
              <span className="bubble" aria-hidden="true">{"ABCD"[i]}</span><span>{option}</span>
            </button>
          );
        })}
      </div>
      <div className="qotd-result" aria-live="polite">
        {done && (
          <p><strong>{picked === q.correct ? "Correct!" : "Not quite."}</strong> {q.explanation}</p>
        )}
      </div>
    </div>
  );
}
