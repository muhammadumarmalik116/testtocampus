import ActionForm from "@/components/ActionForm";
import ShareButton from "@/components/ShareButton";
import { createClient } from "@/lib/supabase/server";
import { addReviewer, removeReviewer } from "../actions";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://testtocampus.netlify.app";

export default async function AdminTeam() {
  const supabase = await createClient();
  const [{ data: team }, { data: stats }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, role").in("role", ["reviewer", "admin"]).order("role"), supabase.rpc("site_stats"),
  ]);
  const checked = await Promise.all((team ?? []).map((p) => supabase.from("questions").select("id", { count: "exact", head: true }).eq("reviewed_by", p.id).then((r) => r.count ?? 0)));
  return (
    <>
      <h2>Teachers who check questions</h2>
      <p className="muted">They can read questions with answers, confirm them, or hide a wrong one. They cannot see students, payments or anything else in Admin. {stats?.reviewed ?? 0} of {stats?.questions ?? 0} questions are checked.</p>
      <div className="table-wrap"><table className="admin-table">
        <thead><tr><th scope="col">Person</th><th scope="col">Role</th><th scope="col">Checked (all copies)</th><th scope="col"><span className="sr-only">Remove</span></th></tr></thead>
        <tbody>{(team ?? []).map((p, i) => (
          <tr key={p.id}>
            <td>{p.full_name || "No name yet"}<br /><span className="small muted">{p.email}</span></td><td>{p.role === "admin" ? "Admin" : "Teacher"}</td><td>{checked[i]}</td>
            <td>{p.role === "reviewer" && <form action={removeReviewer}><input type="hidden" name="email" value={p.email} /><button className="btn small outline" aria-label={`Remove ${p.email}`}>Remove</button></form>}</td>
          </tr>
        ))}</tbody>
      </table></div>
      <h2 style={{ marginTop: "2rem" }}>Add a teacher</h2>
      <ActionForm action={addReviewer} submit="Add teacher">
        <p className="muted small">They must sign in to the site once first. Then enter the email they used.</p>
        <label htmlFor="email">Their email</label><input id="email" name="email" type="email" required />
      </ActionForm>
      <p style={{ marginTop: "1rem" }}><ShareButton label="Send them the link" url={`${SITE}/review`} text="Please help check our entry test questions. Sign in here, then tell me the email you used:" /></p>
    </>
  );
}
