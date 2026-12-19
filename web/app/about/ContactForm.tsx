"use client";
import { useActionState } from "react";
import { sendMessage, type FormState } from "./actions";

export default function ContactForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(sendMessage, null);
  if (state?.ok) return <p className="alert ok" role="status">{state.message}</p>;
  return (
    <form className="form" action={action}>
      <label htmlFor="name">Name</label>
      <input type="text" id="name" name="name" autoComplete="name" required minLength={2} maxLength={100} />
      <label htmlFor="email">Email</label>
      <input type="email" id="email" name="email" autoComplete="email" required />
      <label htmlFor="message">Message</label>
      <textarea id="message" name="message" rows={5} required minLength={10} maxLength={3000} />
      {state && !state.ok && <p className="alert bad" role="alert">{state.message}</p>}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Sending…" : "Send"}</button>
    </form>
  );
}
