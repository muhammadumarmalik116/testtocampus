"use client";
import { useActionState, useEffect, useState } from "react";
import type { PaymentAccount, Plan, Test } from "@/lib/types";
import { checkCode, submitPayment, type CheckoutState } from "./actions";

export default function CheckoutForm({ plan, tests, accounts, reference, startCode }: {
  plan: Plan; tests: Test[]; accounts: Record<string, PaymentAccount>; reference: string; startCode: string;
}) {
  const [method, setMethod] = useState(Object.keys(accounts)[0] ?? "easypaisa");
  const [state, action, pending] = useActionState<CheckoutState, FormData>(submitPayment, null);
  const [typed, setTyped] = useState(startCode);
  const [promo, setPromo] = useState<{ code: string; percent: number; price: number } | null>(null);
  const [codeError, setCodeError] = useState("");
  const [checking, setChecking] = useState(false);
  const price = promo?.price ?? plan.price_pkr;
  async function apply(code: string) {
    if (!code.trim()) return;
    setChecking(true); setCodeError("");
    try {
      const r = await checkCode(plan.id, code);
      if (r.ok) setPromo(r); else { setPromo(null); setCodeError(r.message); }
    } catch { setCodeError("The code could not be checked. Please try again."); }
    setChecking(false);
  }
  // A shared link can carry a code: /checkout/season?code=ALI20
  useEffect(() => { if (startCode) apply(startCode); }, [startCode]); // eslint-disable-line react-hooks/exhaustive-deps
  const account = accounts[method];
  const choices = tests.filter((t) => !plan.excluded_test_ids.includes(t.id));

  return (
    <form className="form" action={action} style={{ maxWidth: 640 }}>
      <input type="hidden" name="plan" value={plan.id} />
      <input type="hidden" name="code" value={promo?.code ?? ""} />
      <div className="card promo-box">
        <label htmlFor="promo" style={{ marginTop: 0 }}>Discount code (if you have one)</label>
        <div className="code-row">
          <input id="promo" value={typed} maxLength={20} autoComplete="off" autoCapitalize="characters" onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(typed); } }} />
          <button type="button" className="btn outline small" disabled={checking || !typed.trim()} onClick={() => apply(typed)}>{checking ? "Checking…" : "Apply"}</button>
        </div>
        <div aria-live="polite">
          {promo && <p className="hint ok-text">{promo.code}: {promo.percent}% off. You pay Rs {promo.price.toLocaleString("en-PK")} instead of Rs {plan.price_pkr.toLocaleString("en-PK")}. <button type="button" className="report-link" onClick={() => { setPromo(null); setTyped(""); }}>Remove</button></p>}
          {codeError && <p className="error">{codeError}</p>}
        </div>
      </div>
      <ol className="pay-steps">
        {plan.per_test && (
          <li>
            <label htmlFor="test" style={{ marginTop: 0 }}>Choose your test</label>
            <select id="test" name="test" required defaultValue="">
              <option value="" disabled>Select a test</option>
              {choices.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </li>
        )}
        <li>
          <strong>Choose how you will pay</strong>
          <div className="method-tabs" style={{ marginTop: ".6rem" }} role="radiogroup" aria-label="Payment method">
            {Object.entries(accounts).map(([key, a]) => (
              <label key={key}><input type="radio" name="method" value={key} checked={method === key} onChange={() => setMethod(key)} /> {a.title}</label>
            ))}
          </div>
        </li>
        <li>
          <strong>Send exactly Rs {price.toLocaleString("en-PK")} to:</strong>
          {account && (
            <dl className="account-box card" style={{ marginTop: ".6rem" }}>
              <dt>{account.title}</dt><dd>{account.account_number}</dd>
              <dt>Name</dt><dd>{account.account_name}</dd>
              {account.bank_name && <><dt>Bank</dt><dd>{account.bank_name}</dd></>}
            </dl>
          )}
          <p className="hint">If your app lets you add a message, write your code: <span className="ref-code">{reference}</span></p>
        </li>
        <li>
          <strong>Tell us about your payment</strong>
          <label htmlFor="txn">Transaction ID (TID)</label>
          <input id="txn" name="txn" required minLength={4} maxLength={64} autoComplete="off" placeholder="From your payment SMS or receipt" />
          <label htmlFor="sender">Paid from (mobile number or account)</label>
          <input id="sender" name="sender" required minLength={4} maxLength={60} inputMode="tel" placeholder="e.g. 03XX XXXXXXX" />
          <label htmlFor="screenshot">Screenshot of the payment (optional, helps us approve faster)</label>
          <input id="screenshot" name="screenshot" type="file" accept="image/jpeg,image/png,image/webp" />
        </li>
      </ol>
      {state && <p className="alert bad" role="alert">{state.message}</p>}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Sending…" : "Submit payment for approval"}</button>
      <p className="hint">We check every payment by hand, usually within a few hours. Your pass starts when it is approved.</p>
    </form>
  );
}
