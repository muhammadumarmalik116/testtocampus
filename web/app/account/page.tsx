import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getTests, testName } from "@/lib/data";
import { formatDateTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { METHOD_NAMES } from "@/lib/types";
import ProfileForm from "./ProfileForm";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const session = await requireUser("/account");
  const { paid } = await searchParams;
  const supabase = await createClient();
  const [tests, passes, payments] = await Promise.all([
    getTests(),
    supabase.rpc("my_passes").then((r) => r.data ?? []),
    supabase.from("payments").select("id, plan_id, test_id, method, txn_ref, amount_pkr, status, note, created_at, plans(name)")
      .order("created_at", { ascending: false }).then((r) => r.data ?? []),
  ]);
  const profile = session.profile!;

  return (
    <>
      <div className="page-head"><div className="container"><h1>My account</h1><p>{session.user.email}</p></div></div>
      {paid && (
        <section className="container" style={{ paddingBottom: 0 }}>
          <p className="alert ok" role="status"><strong>Payment received for checking.</strong> We will approve it soon, usually within a few hours. It shows as &ldquo;pending&rdquo; below until then.</p>
        </section>
      )}
      <section className="container dash-grid" style={{ alignItems: "start" }}>
        <div className="card">
          <h2>Profile</h2>
          <ProfileForm profile={profile} tests={tests} />
        </div>
        <div>
          <div className="card">
            <h2>My passes</h2>
            {passes.length === 0 ? (
              <p className="muted">You are on the free plan. <Link href="/pricing">See passes</Link></p>
            ) : (
              <ul className="list-plain">
                {passes.map((p: { plan_name: string; test_ids: string[]; ends_at: string }, i: number) => (
                  <li key={i}><span><strong>{p.plan_name}</strong><br /><span className="muted small">{p.test_ids.length ? p.test_ids.map((id) => testName(tests, id)).join(", ") : "All tests"}</span></span>
                    <span className="small">Until {formatDateTime(p.ends_at)}</span></li>
                ))}
              </ul>
            )}
          </div>
          <div className="card" style={{ marginTop: "1rem" }}>
            <h2>Payments</h2>
            {payments.length === 0 ? <p className="muted">No payments yet.</p> : (
              <ul className="list-plain">
                {payments.map((p) => (
                  <li key={p.id}>
                    <span><strong>{(p.plans as unknown as { name: string } | null)?.name ?? p.plan_id}</strong>{p.test_id && ` (${testName(tests, p.test_id)})`}<br />
                      <span className="muted small">Rs {p.amount_pkr.toLocaleString("en-PK")} · {METHOD_NAMES[p.method]} · {p.txn_ref} · {formatDateTime(p.created_at)}</span>
                      {p.note && <><br /><span className="small">{p.note}</span></>}</span>
                    <span className={`status ${p.status}`}>{p.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <form action="/auth/signout" method="post" style={{ marginTop: "1rem" }}>
            <button className="btn outline" type="submit">Sign out</button>
          </form>
        </div>
      </section>
    </>
  );
}
