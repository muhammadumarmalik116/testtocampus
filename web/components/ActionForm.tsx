"use client";
import { useActionState } from "react";

type State = { ok: boolean; message: string } | null;

// An admin form that says what happened, instead of failing with an error page.
export default function ActionForm({ action: run, submit, children }: { action: (prev: State, form: FormData) => Promise<State>; submit: string; children: React.ReactNode }) {
  const [state, action, pending] = useActionState<State, FormData>(run, null);
  return (
    <form action={action} className="card form admin-form" style={{ maxWidth: 760 }}>
      {children}
      {state && <p className={`alert ${state.ok ? "ok" : "bad"}`} role={state.ok ? "status" : "alert"}>{state.message}</p>}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : submit}</button>
    </form>
  );
}
