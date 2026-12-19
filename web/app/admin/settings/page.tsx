import { createClient } from "@/lib/supabase/server";
import type { PaymentAccount, Plan } from "@/lib/types";
import { savePlan, saveSettings } from "../actions";

const METHODS = [["easypaisa", "Easypaisa"], ["jazzcash", "JazzCash"], ["raast", "Raast"], ["bank", "Bank transfer"]] as const;

export default async function AdminSettings() {
  const supabase = await createClient();
  const [{ data: plans }, { data: settings }] = await Promise.all([
    supabase.from("plans").select("*").order("sort"),
    supabase.from("app_settings").select("*"),
  ]);
  const get = (key: string) => settings?.find((s) => s.key === key)?.value;
  const accounts = (get("payment_accounts") ?? {}) as Record<string, PaymentAccount>;

  return (
    <>
      <h2>Passes and prices</h2>
      {(plans as Plan[] ?? []).map((p) => (
        <form key={p.id} action={savePlan} className="card form admin-form" style={{ maxWidth: 760, marginBottom: "1rem" }}>
          <input type="hidden" name="id" value={p.id} />
          <div className="pair three">
            <div><label htmlFor={`n-${p.id}`}>Name</label><input id={`n-${p.id}`} name="name" defaultValue={p.name} required /></div>
            <div><label htmlFor={`p-${p.id}`}>Price (Rs)</label><input id={`p-${p.id}`} name="price_pkr" type="number" min="1" defaultValue={p.price_pkr} required /></div>
            <div><label htmlFor={`v-${p.id}`}>{p.valid_until ? "Valid until" : "Days"}</label>
              {p.valid_until ? <input id={`v-${p.id}`} name="valid_until" type="date" defaultValue={p.valid_until} required />
                : <input id={`v-${p.id}`} name="days" type="number" min="1" defaultValue={p.days ?? 30} required />}</div>
          </div>
          <p className="row">
            <label className="check"><input type="checkbox" name="active" defaultChecked={p.active} /> On sale</label>
            <label className="check"><input type="checkbox" name="featured" defaultChecked={p.featured} /> Highlight as best value</label>
            <button className="btn small" type="submit">Save</button>
          </p>
        </form>
      ))}

      <h2 style={{ marginTop: "2rem" }}>Payment accounts shown at checkout</h2>
      <form action={saveSettings} className="card form admin-form" style={{ maxWidth: 760 }}>
        <p className="muted small">Leave a number empty to hide that method.</p>
        {METHODS.map(([key, label]) => (
          <fieldset key={key}>
            <legend>{label}</legend>
            <div className="pair">
              <div><label htmlFor={`${key}_number`}>{key === "raast" ? "Raast ID" : key === "bank" ? "IBAN / account number" : "Mobile account number"}</label>
                <input id={`${key}_number`} name={`${key}_number`} defaultValue={accounts[key]?.account_number?.startsWith("SET IN") ? "" : accounts[key]?.account_number ?? ""} /></div>
              <div><label htmlFor={`${key}_name`}>Account name</label>
                <input id={`${key}_name`} name={`${key}_name`} defaultValue={accounts[key]?.account_name?.startsWith("SET IN") ? "" : accounts[key]?.account_name ?? ""} /></div>
            </div>
            {key === "bank" && <><label htmlFor="bank_bank">Bank name</label><input id="bank_bank" name="bank_bank" defaultValue={accounts.bank?.bank_name?.startsWith("SET IN") ? "" : accounts.bank?.bank_name ?? ""} /></>}
          </fieldset>
        ))}
        <label htmlFor="free_daily_questions">Free practice questions per day</label>
        <input id="free_daily_questions" name="free_daily_questions" type="number" min="0" max="500" defaultValue={Number(get("free_daily_questions") ?? 25)} />
        <button className="btn" type="submit">Save settings</button>
      </form>
    </>
  );
}
