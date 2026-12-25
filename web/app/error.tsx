"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";
import Art from "@/components/Art";

// Shown when a page could not be prepared, for example when the database does not answer.
export default function PageError({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  useEffect(() => console.error(error), [error]);
  return (
    <section className="container empty-state">
      <Art name="offline" />
      <h1>This page did not load</h1>
      <p className="muted">The connection may have dropped, or we may be having trouble. Your saved answers and progress are safe.</p>
      <p className="row"><button type="button" className="btn" onClick={() => startTransition(() => { router.refresh(); reset(); })}>Try again</button><Link className="btn outline" href="/">Go home</Link></p>
    </section>
  );
}
