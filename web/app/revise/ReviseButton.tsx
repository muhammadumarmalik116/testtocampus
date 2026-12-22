"use client";
import { useActionState } from "react";
import { startReview, type ReviseState } from "./actions";

export default function ReviseButton({ test, due }: { test: string; due: number }) {
  const [state, action, pending] = useActionState<ReviseState, FormData>(startReview, null);
  return (
    <form action={action}>
      <input type="hidden" name="test" value={test} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Starting…" : `Revise ${Math.min(due, 20)} now`}</button>
      {state && <p className="alert bad small" role="alert">{state.message}</p>}
    </form>
  );
}
