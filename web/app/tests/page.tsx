import type { Metadata } from "next";
import { getTests } from "@/lib/data";
import TestFinder from "./TestFinder";

export const metadata: Metadata = { title: "Entry Tests", description: "Compare Pakistan's university entry tests: pattern, marking, eligibility, fee and merit formula." };

// Built once and kept in the cache for everyone; built again every 5 minutes and after admin changes.
export const revalidate = 300;

export default async function TestsPage() {
  const tests = await getTests();
  return (
    <>
      <div className="page-head"><div className="container"><h1>Entry Tests</h1><p>Search by name or filter by field. Tick two or three to compare.</p></div></div>
      <section className="container">
        <h2 className="sr-only">Search and filter tests</h2>
        <TestFinder tests={tests} />
      </section>
    </>
  );
}
