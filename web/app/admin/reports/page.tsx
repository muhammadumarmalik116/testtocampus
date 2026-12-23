import Link from "next/link";
import { formatDateTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { dismissReport, markReportFixed } from "../actions";

export default async function AdminReports() {
  const supabase = await createClient();
  const { data: reports } = await supabase.from("question_reports").select("*, questions(body, test_id, subject)")
    .order("status").order("created_at", { ascending: false }).limit(200);
  if (!reports?.length) return <p className="card empty">No error reports yet.</p>;
  return (
    <div className="table-wrap"><table className="admin-table">
      <thead><tr><th scope="col">When</th><th scope="col">Question</th><th scope="col">Report</th><th scope="col">Status</th></tr></thead>
      <tbody>{reports.map((r) => {
        const q = r.questions as { body: string; subject: string } | null;
        return (
          <tr key={r.id}>
            <td>{formatDateTime(r.created_at)}</td>
            <td>{q?.body}<br /><Link className="small" href={`/admin/questions/${r.question_id}`}>Edit question</Link></td>
            <td>{r.reason}</td>
            <td className="actions">
              <span className={`status ${r.status}`}>{r.status}</span>
              {r.status === "open" ? (
                <form action={markReportFixed} style={{ display: "block", marginTop: ".4rem" }}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="text" name="note" placeholder="What you changed" aria-label="Resolution note" />
                  <label className="check small"><input type="checkbox" name="is_public" /> Show this note on the public Corrections page</label>
                  <button className="btn small">Fixed</button>{" "}
                  <button className="btn small outline" formAction={dismissReport}>Not a mistake</button>
                </form>
              ) : r.resolution_note && <p className="small">{r.resolution_note}{r.is_public && " (public)"}</p>}
            </td>
          </tr>
        );
      })}</tbody>
    </table></div>
  );
}
