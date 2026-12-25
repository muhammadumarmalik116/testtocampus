"use client";
import { useState } from "react";
import { useMe } from "./Session";
import { reportQuestion } from "@/app/quiz/[id]/actions";

// "Report an error" under a question: a short note goes to the admin's reports list.
export default function ReportButton({ questionId }: { questionId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  if (result?.ok) return <p className="small muted" role="status">{result.message}</p>;
  if (!open) return <button type="button" className="report-link" onClick={() => setOpen(true)}>Report an error</button>;
  return (
    <div style={{ marginTop: ".6rem" }}>
      <label className="small" htmlFor={`r-${questionId}`}>What is wrong with this question?</label>
      <textarea id={`r-${questionId}`} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} />
      {result && <p className="error" role="alert">{result.message}</p>}
      <div className="row" style={{ marginTop: ".4rem" }}>
        <button type="button" className="btn small" onClick={async () => setResult(await reportQuestion(questionId, reason).catch(() => ({ ok: false, message: "No connection. Please try again." })))}>Send report</button>
        <button type="button" className="btn small outline" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}

// On public pages: only signed-in students can send a report.
export function SignedInReport({ questionId }: { questionId: string }) {
  return useMe()?.signedIn ? <ReportButton questionId={questionId} /> : null;
}
