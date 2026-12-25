import type { Metadata } from "next";
import Link from "next/link";
import NewsCard from "@/components/NewsCard";
import KeepFresh from "@/components/KeepFresh";
import { getTests, testName } from "@/lib/data";
import { getNews, NEWS_KINDS } from "@/lib/news";

export const metadata: Metadata = {
  title: "Verified news",
  description: "Entry test date changes, syllabus updates and rumour checks for MDCAT, ECAT, NUST NET and more. Checked against official sources before we post.",
};

// Built once and kept in the cache for everyone; built again every 5 minutes and after admin changes.
export const revalidate = 300;

// The "verify before you forward" page: every post says how sure we are, with its source.
export default async function News() {
  const [tests, posts] = await Promise.all([getTests(), getNews()]);
  return (
    <>
      <KeepFresh at={Date.now()} />
      <div className="page-head"><div className="container">
        <h1>Verified news</h1>
        <p>Date changes, syllabus updates and rumour checks. Before you forward a &quot;leaked paper&quot; or a new date on WhatsApp, check here.</p>
      </div></div>
      <section className="container">
        <ul className="legend">
          {Object.entries(NEWS_KINDS).map(([k, v]) => <li key={k}><span className={`news-badge news-badge-${k}`}>{v.label}</span> {v.hint}</li>)}
        </ul>
        {posts.length === 0 ? <p className="card empty">No news yet. <Link href="/dates">See all test dates</Link></p>
          : <div className="news-list">{posts.map((p) => <NewsCard key={p.id} post={p} testName={p.test_id ? testName(tests, p.test_id) : undefined} />)}</div>}
      </section>
    </>
  );
}
