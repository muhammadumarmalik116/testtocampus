"use client";
import Link from "next/link";
import { useActionState } from "react";
import type { StartState } from "@/app/quizzes/actions";

// A button that starts a quiz through a server action and shows why if it cannot.
export default function StartButton({ action: start, fields, label, name, small, outline }: {
  action: (prev: StartState, form: FormData) => Promise<StartState>; fields: Record<string, string | number>;
  label: string; name?: string; small?: boolean; outline?: boolean;
}) {
  const [state, action, pending] = useActionState<StartState, FormData>(start, null);
  return (
    <form action={action}>
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button className={`btn${small ? " small" : ""}${outline ? " outline" : ""}`} type="submit" disabled={pending} aria-label={name}>{pending ? "Opening…" : label}</button>
      {state && <p className="alert bad small" role="alert">{state.message} {state.code === "premium_required" || state.code === "daily_limit" ? <Link href="/pricing">See passes</Link> : null}</p>}
    </form>
  );
}
