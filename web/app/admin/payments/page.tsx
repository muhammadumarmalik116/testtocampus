import Link from "next/link";
import { getTests, testName } from "@/lib/data";
import { formatDateTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { METHOD_NAMES } from "@/lib/types";
import { approvePayment, refundPayment, rejectPayment } from "../actions";

const STATUSES = ["pending", "approved", "rejected", "refunded"];

export default async function AdminPayments({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status: raw } = await searchParams;
  const status = STATUSES.includes(raw ?? "") ? raw! : "pending";
  const supabase = await createClient();
  const [tests, { data: payments }] = await Promise.all([
    getTests(),
    supabase.from("payments").select("*, plans(name), profiles!payments_user_id_fkey(full_name, email)")
      .eq("status", status).order("created_at", { ascending: status === "pending" }).limit(200),
  ]);
  // Screenshots are private: make short-lived links for the admin.
  const withProof = await Promise.all((payments ?? []).map(async (p) => ({
    ...p,
    proof: p.screenshot_path ? (await supabase.storage.from("payment-proofs").createSignedUrl(p.screenshot_path, 600)).data?.signedUrl : null,
  })));

  return (
    <>
      <div className="chips" role="group" aria-label="Payment status">
        {STATUSES.map((s) => <Link key={s} className={`chip${s === status ? " active" : ""}`} href={`/admin/payments?status=${s}`}>{s}</Link>)}
      </div>
      <p className="muted small">Before approving, find the transaction ID and amount in the receiving account&apos;s history. Approving switches the pass on at once.</p>
      {withProof.length === 0 ? <p className="card empty">No {status} payments.</p> : (
        <div className="table-wrap"><table className="admin-table">
          <thead><tr><th scope="col">When</th><th scope="col">Student</th><th scope="col">Plan</th><th scope="col">Paid</th><th scope="col">Transaction</th><th scope="col">Action</th></tr></thead>
          <tbody>
            {withProof.map((p) => {
              const who = p.profiles as { full_name: string; email: string } | null;
              return (
                <tr key={p.id}>
                  <td>{formatDateTime(p.created_at)}</td>
                  <td>{who?.full_name || "—"}<br /><span className="small muted">{who?.email}</span></td>
                  <td>{(p.plans as { name: string } | null)?.name}{p.test_id && <><br /><span className="small">{testName(tests, p.test_id)}</span></>}</td>
                  <td>Rs {p.amount_pkr.toLocaleString("en-PK")}<br /><span className="small">{METHOD_NAMES[p.method]}</span>{p.promo_code && <><br /><span className="small">Code {p.promo_code}</span></>}</td>
                  <td><strong>{p.txn_ref}</strong><br /><span className="small">From {p.sender_account} · Ref {p.reference_code}</span>
                    {p.proof && <><br /><a href={p.proof} target="_blank" rel="noopener">Screenshot</a></>}</td>
                  <td className="actions">
                    {p.status === "pending" ? (
                      <form action={approvePayment}>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="text" name="note" placeholder="Note (optional)" aria-label="Note" />
                        <button className="btn small">Approve</button>{" "}
                        <button className="btn small danger" formAction={rejectPayment}>Reject</button>
                      </form>
                    ) : p.status === "approved" ? (
                      <form action={refundPayment}>
                        <input type="hidden" name="id" value={p.id} />
                        <span className="small">{p.note}</span><br />
                        <button className="btn small outline">Refund (ends the pass)</button>
                      </form>
                    ) : <span className="small">{p.note}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
      )}
    </>
  );
}
