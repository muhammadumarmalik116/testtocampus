import type { Metadata } from "next";
import Link from "next/link";
import { PassLink, PromoNote } from "./Promo";
import { getCounts, getPlans, getTests, testName } from "@/lib/data";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Pricing", description: "Free daily practice, or one prepaid pass for unlimited practice, timed mocks, rank and analytics. No auto-renewal." };

const PAID_FEATURES = ["Unlimited practice, by subject or topic", "Unlimited timed mocks at real paper speed", "A study plan that uses the whole bank", "Rank, percentile and the full mistake notebook"];

// Built once and kept in the cache for everyone; built again every 5 minutes and after admin changes.
export const revalidate = 300;

export default async function PricingPage() {
  const [plans, tests, counts] = await Promise.all([getPlans(), getTests(), getCounts()]);
  const bank = tests.map((t) => ({ ...t, free: 0, total: 0 }));
  for (const c of counts) { const b = bank.find((x) => x.id === c.test_id); if (b) { b.free += c.free; b.total += c.total; } }
  return (
    <>
      <div className="page-head"><div className="container"><h1>Pricing</h1><p>Pay once with Easypaisa, JazzCash, Raast or bank transfer. Passes never renew by themselves.</p></div></div>
      <section className="container">
        <h2 className="sr-only">Plans</h2>
        <PromoNote />
        <div className="price-grid">
          <article className="card price-card">
            <h3>Free</h3>
            <p className="price">Rs 0</p>
            <ul>
              <li>All test info, dates, calculator and prep links</li>
              <li>25 practice questions a day with explanations</li>
              <li>1 timed mock per test, and the weekend national mock</li>
              <li>Daily Challenge, smart revision and a study plan</li>
              <li>Saved progress and your latest 10 mistakes</li>
            </ul>
            <Link className="btn outline block" href="/login?next=/quizzes">Start free</Link>
          </article>
          {plans.map((p) => (
            <article key={p.id} className={`card price-card${p.featured ? " featured" : ""}`}>
              {p.featured && <span className="ribbon">Best value</span>}
              <h3>{p.name}</h3>
              <p className="price">Rs {p.price_pkr.toLocaleString("en-PK")} <small>one time</small></p>
              <p className="muted small">
                {p.per_test ? `Pick one test${p.excluded_test_ids.length ? ` (not ${p.excluded_test_ids.map((id) => testName(tests, id)).join(", ")})` : ""}`
                  : p.test_ids.length ? p.test_ids.map((id) => testName(tests, id)).join(", ") : "Every test on Test to Campus"}
                {" · "}{p.valid_until ? `valid until ${formatDate(p.valid_until)}` : `${p.days} days`}
              </p>
              <ul>{PAID_FEATURES.map((f) => <li key={f}>{f}</li>)}</ul>
              <PassLink plan={p.id} name={p.name} featured={p.featured} />
            </article>
          ))}
        </div>
      </section>
      <section className="container">
        <h2>What is in the bank today</h2>
        <p className="muted">Real counts, so you know what you are paying for. Some questions serve more than one test. A mock uses questions you have not seen first, then repeats.</p>
        <div className="table-wrap"><table>
          <thead><tr><th scope="col">Test</th><th scope="col">Free</th><th scope="col">With a pass</th></tr></thead>
          <tbody>{bank.filter((b) => b.total > 0).map((b) => <tr key={b.id}><td>{b.name}</td><td>{b.free}</td><td><strong>{b.total}</strong></td></tr>)}</tbody>
        </table></div>
        <p className="row"><Link href="/mcqs">See sample questions first</Link><Link href="/corrections">How we fix mistakes</Link></p>
      </section>
      <section className="container">
        <h2>Questions about paying</h2>
        <details className="acc"><summary className="acc-btn">How does paying work?</summary><div className="acc-panel"><p>Choose a pass, send the amount to our Easypaisa, JazzCash, Raast or bank account, then enter the transaction ID. We check it and switch your pass on, usually within a few hours.</p></div></details>
        <details className="acc"><summary className="acc-btn">Does it renew automatically?</summary><div className="acc-panel"><p>No. A pass is paid once and simply ends on its end date.</p></div></details>
        <details className="acc"><summary className="acc-btn">Can I get a refund?</summary><div className="acc-panel"><p>Yes: a full refund within 7 days of approval if you have attempted fewer than 2 full mocks. <Link href="/about">Contact us</Link>.</p></div></details>
      </section>
    </>
  );
}
