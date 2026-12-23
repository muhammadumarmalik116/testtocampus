import type { Metadata } from "next";
import { requireReviewer } from "@/lib/auth";
import { getCounts, getTests } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { ReviewState } from "@/lib/types";
import ReviewDesk from "./ReviewDesk";

export const metadata: Metadata = { title: "Check questions", robots: { index: false } };

export default async function ReviewPage() {
  await requireReviewer("/review");
  const supabase = await createClient();
  const [tests, counts, { data }] = await Promise.all([getTests(), getCounts(), supabase.rpc("review_next", {})]);
  return (
    <>
      <div className="page-head"><div className="container"><h1>Check questions</h1><p>Read the question, our answer and the explanation. Work it out yourself first if you can. Students see a badge on every question you confirm.</p></div></div>
      <section className="container"><ReviewDesk initial={data as ReviewState} tests={tests.map((t) => ({ id: t.id, name: t.name }))} subjects={counts.map((c) => ({ test_id: c.test_id, subject: c.subject }))} /></section>
    </>
  );
}
