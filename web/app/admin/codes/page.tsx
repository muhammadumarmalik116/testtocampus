import ActionForm from "@/components/ActionForm";
import { formatDate, todayInPakistan } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { addCode, toggleCode } from "../actions";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://testtocampus.netlify.app";

export default async function AdminCodes() {
  const supabase = await createClient();
  const [{ data: codes }, { data: sales }] = await Promise.all([
    supabase.from("promo_codes").select("*").order("created_at", { ascending: false }),
    supabase.from("payments").select("promo_code, amount_pkr, status").not("promo_code", "is", null),
  ]);
  const today = todayInPakistan();
  return (
    <>
      <h2>Discount codes</h2>
      <p className="muted">Give one code to each ambassador or campaign, and see here how much it sold.</p>
      {!codes?.length ? <p className="card empty">No codes yet.</p> : (
        <div className="table-wrap"><table className="admin-table">
          <thead><tr><th scope="col">Code</th><th scope="col">Discount</th><th scope="col">Limits</th><th scope="col">Approved sales</th><th scope="col">Status</th></tr></thead>
          <tbody>{codes.map((c) => {
            const mine = (sales ?? []).filter((s) => s.promo_code === c.code);
            const paid = mine.filter((s) => s.status === "approved"), waiting = mine.filter((s) => s.status === "pending").length;
            const over = c.expires_on && c.expires_on < today;
            return (
              <tr key={c.code}>
                <td><strong>{c.code}</strong>{c.label && <><br /><span className="small muted">{c.label}</span></>}<br /><span className="small muted">{SITE}/pricing?code={c.code}</span></td>
                <td>{c.percent}%</td>
                <td>{c.max_uses ? `${paid.length + waiting} of ${c.max_uses} used` : "No limit"}<br /><span className="small muted">{c.expires_on ? `until ${formatDate(c.expires_on)}` : "no end date"}</span></td>
                <td>{paid.length} · Rs {paid.reduce((n, s) => n + s.amount_pkr, 0).toLocaleString("en-PK")}{waiting > 0 && <><br /><span className="small muted">{waiting} waiting</span></>}</td>
                <td><span className={`status ${c.active && !over ? "approved" : "dismissed"}`}>{over ? "ended" : c.active ? "on" : "off"}</span>{" "}
                  <form action={toggleCode}><input type="hidden" name="code" value={c.code} /><input type="hidden" name="active" value={String(!c.active)} /><button className="btn small outline" aria-label={`Turn ${c.code} ${c.active ? "off" : "on"}`}>Turn {c.active ? "off" : "on"}</button></form></td>
              </tr>
            );
          })}</tbody>
        </table></div>
      )}
      <h2 style={{ marginTop: "2rem" }}>Make a code</h2>
      <ActionForm action={addCode} submit="Make code">
        <div className="pair">
          <div><label htmlFor="code">Code</label><input id="code" name="code" required maxLength={20} placeholder="e.g. ALI20" /></div>
          <div><label htmlFor="percent">Discount (%)</label><input id="percent" name="percent" type="number" min="1" max="90" required defaultValue={20} /></div>
        </div>
        <label htmlFor="label">Who or what is it for?</label><input id="label" name="label" maxLength={100} placeholder="e.g. Ali, Lahore ambassador" />
        <div className="pair">
          <div><label htmlFor="max_uses">Most uses (empty = no limit)</label><input id="max_uses" name="max_uses" type="number" min="1" /></div>
          <div><label htmlFor="expires_on">Last day (empty = no end)</label><input id="expires_on" name="expires_on" type="date" min={today} /></div>
        </div>
      </ActionForm>
    </>
  );
}
