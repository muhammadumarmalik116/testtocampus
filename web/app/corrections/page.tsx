import type { Metadata } from "next";
import Link from "next/link";
import { getStats, getTests, testName } from "@/lib/data";
import { formatDate } from "@/lib/dates";
import { must, publicClient } from "@/lib/supabase/public";

export const metadata: Metadata = { title: "Corrections", description: "Every mistake we have fixed in our question bank, in the open.", alternates: { canonical: "/corrections" } };

type Correction = { test_id: string; subject: string; topic: string; note: string; fixed_at: string };

// Built once and kept in the cache for everyone; built again every 5 minutes and after admin changes.
export const revalidate = 300;

export default async function Corrections() {
  const [tests, data, stats] = await Promise.all([getTests(), publicClient().rpc("public_corrections").then(must), getStats()]);
  const rows = (data ?? []) as Correction[];
  return (
    <>
      <div className="page-head"><div className="container"><h1>Corrections</h1><p>A wrong answer key costs you marks. When we find a mistake, we fix it for everyone and write it down here.</p></div></div>
      <section className="container dash-grid">
        <div className="card kpi"><strong>{stats?.questions ?? 0}</strong><span>questions in the bank</span></div>
        <div className="card kpi"><strong>{stats?.reviewed ?? 0}</strong><span>checked by a teacher so far</span></div>
        <div className="card kpi"><strong>{rows.length}</strong><span>public corrections</span></div>
      </section>
      <section className="container">
        <h2>What we fixed</h2>
        {rows.length === 0 ? <p className="card empty">No corrections published yet.</p> : (
          <ul className="list-plain card">
            {rows.map((r, i) => (
              <li key={i}><span><strong>{testName(tests, r.test_id)} · {r.subject}{r.topic && ` · ${r.topic}`}</strong><br />{r.note}</span><span className="muted small">{formatDate(r.fixed_at.slice(0, 10))}</span></li>
            ))}
          </ul>
        )}
      </section>
      <section className="container">
        <h2>Found a mistake?</h2>
        <p>Press <strong>Report an error</strong> under any question and tell us what is wrong. You can also <Link href="/about">write to us</Link>. Questions marked <span className="checked-badge">Checked by a teacher</span> have been read by a second person, who confirmed the answer and the explanation.</p>
      </section>
    </>
  );
}
