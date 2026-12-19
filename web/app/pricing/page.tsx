import type { Metadata } from "next";
import Link from "next/link";
import { getPlans, getTests, testName } from "@/lib/data";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Pricing", description: "Free daily practice, or one prepaid pass for unlimited practice, timed mocks, rank and analytics. No auto-renewal." };

const PAID_FEATURES = ["Unlimited practice with explanations", "Every timed mock in the real format", "Your rank and percentile among students", "Subject analytics and full mistake notebook"];

export default async function PricingPage() {
  const [plans, tests] = await Promise.all([getPlans(), getTests()]);
  return (
    <>
      <div className="page-head"><div className="container"><h1>Pricing</h1><p>Pay once with Easypaisa, JazzCash, Raast or bank transfer. Passes never renew by themselves.</p></div></div>
      <section className="container">
        <h2 className="sr-only">Plans</h2>
        <div className="price-grid">
          <article className="card price-card">
            <h3>Free</h3>
            <p className="price">Rs 0</p>
            <ul>
              <li>All test info, dates, calculator and prep links</li>
              <li>25 practice questions a day with explanations</li>
              <li>1 full timed mock per test</li>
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
              <Link className={`btn block${p.featured ? "" : " outline"}`} href={`/checkout/${p.id}`}>Get {p.name}</Link>
            </article>
          ))}
        </div>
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
