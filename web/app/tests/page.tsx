import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { getTests } from "@/lib/data";
import TestFinder from "./TestFinder";

export const metadata: Metadata = { title: "Entry Tests", description: "Compare Pakistan's university entry tests: pattern, marking, eligibility, fee and merit formula." };

export default async function TestsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [{ q }, tests, session] = await Promise.all([searchParams, getTests(), getSession()]);
  return (
    <>
      <div className="page-head"><div className="container"><h1>Entry Tests</h1><p>Search by name or filter by field. Tick two or three to compare.</p></div></div>
      <section className="container">
        <h2 className="sr-only">Search and filter tests</h2>
        <TestFinder tests={tests} initialQuery={q ?? ""} myTests={session?.profile?.target_tests ?? null} />
      </section>
    </>
  );
}
