import type { Metadata } from "next";
import Link from "next/link";
import { getCounts, getTests } from "@/lib/data";
import { slug } from "@/lib/slug";

export const metadata: Metadata = { title: "Free Sample MCQs with Answers", description: "Free sample MCQs with answers and explanations for MDCAT, ECAT, NUST NET, FAST, GIKI, PIEAS and more, by subject.", alternates: { canonical: "/mcqs" } };

// Built once and kept in the cache for everyone; built again every 5 minutes and after admin changes.
export const revalidate = 300;

export default async function Mcqs() {
  const [tests, counts] = await Promise.all([getTests(), getCounts()]);
  return (
    <>
      <div className="page-head"><div className="container"><h1>Free sample MCQs</h1><p>Up to 10 questions per subject with the answer and the reason. No account needed.</p></div></div>
      <section className="container">
        <h2 className="sr-only">Choose a test and subject</h2>
        <div className="grid-2">
          {tests.map((t) => {
            const subjects = counts.filter((c) => c.test_id === t.id && c.free > 0);
            return subjects.length > 0 && (
              <article key={t.id} className="card">
                <h3>{t.name}</h3>
                <p className="chips">{subjects.map((c) => <Link key={c.subject} className="chip" href={`/mcqs/${t.id}/${slug(c.subject)}`} aria-label={`${t.name} ${c.subject} MCQs`}>{c.subject}</Link>)}</p>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
