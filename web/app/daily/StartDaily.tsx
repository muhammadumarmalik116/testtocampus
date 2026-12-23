"use client";
import { useActionState } from "react";
import { startDaily, type DailyState } from "./actions";

export default function StartDaily({ test, label }: { test: string; label: string }) {
  const [state, action, pending] = useActionState<DailyState, FormData>(startDaily, null);
  return (
    <form action={action}>
      <input type="hidden" name="test" value={test} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Opening…" : label}</button>
      {state && <p className="alert bad small" role="alert">{state.message}</p>}
    </form>
  );
}
